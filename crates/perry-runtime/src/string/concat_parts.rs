//! Concatenation of any number of operands.
//!
//! An operand is a value or a source literal. Codegen knows a literal's bytes
//! and lengths, so it passes them as constants instead of a heap string.
//!
//! One function, [`write_operands`], writes the text. It writes to where the
//! result will stay: the free end of the open nursery block, or a cell that
//! was allocated first when the block has no room.

use super::concat::{canonicalize_surrogate_pairs, copy_bytes_small, format_number_into};
use super::growing::{STRING_APPENDS, next_append};
use super::*;
use crate::value::{
    JSValue, SHORT_STRING_LEN_SHIFT, SHORT_STRING_MAX_LEN, SHORT_STRING_TAG, TAG_FALSE, TAG_NULL,
    TAG_TRUE, TAG_UNDEFINED, js_jsvalue_to_string, short_string_parts,
};

/// One operand slot as codegen writes it. A value operand is
/// `{ NaN-boxed bits, CONCAT_PART_VALUE }`. A literal operand is
/// `{ address of its rodata bytes, byte_len | utf16_len << 32 }`; codegen
/// admits only source literals, which are valid UTF-8 with no lone surrogate.
#[repr(C)]
#[derive(Clone, Copy)]
pub struct ConcatPartSlot {
    pub word: u64,
    pub part_meta: u64,
}

impl ConcatPartSlot {
    pub(crate) fn value(value: f64) -> Self {
        Self {
            word: value.to_bits(),
            part_meta: CONCAT_PART_VALUE,
        }
    }

    pub(super) fn is_literal(self) -> bool {
        self.part_meta != CONCAT_PART_VALUE
    }
}

/// `meta` of a value operand. A literal's `meta` carries a UTF-16 length below
/// 2^31 in its high word, so it can never equal this.
pub const CONCAT_PART_VALUE: u64 = u64::MAX;

/// Must match `CONCAT_CHAIN_MAX_PARTS` in `perry-codegen`.
pub(super) const MAX_PARTS: usize = 32;

/// The bits that are clear in five ASCII bytes.
const HIGH_BITS: u64 = 0x80_8080_8080;

const STRING_HEADER_SIZE: usize = std::mem::size_of::<StringHeader>();

#[inline(always)]
pub(super) fn lit_blen(meta: u64) -> u32 {
    meta as u32
}

#[inline(always)]
fn lit_units(meta: u64) -> u32 {
    ((meta >> 32) & 0x7FFF_FFFF) as u32
}

crate::cteval!(pure);
/// The string of `n` operands, inline when it is at most five ASCII bytes and
/// a fresh shared (`refcount == 0`) heap string otherwise.
///
/// Codegen has converted every operand whose conversion can run user code or
/// throw.
#[unsafe(no_mangle)]
pub extern "C" fn js_string_concat_parts(parts: *const ConcatPartSlot, n: i32) -> f64 {
    debug_assert!((0..=MAX_PARTS as i32).contains(&n));
    // SAFETY: codegen passes `n` initialized slots.
    let slots = unsafe { std::slice::from_raw_parts(parts, n as usize) };
    super::growing::switched(
        concat_in_open_block(|text, room| unsafe { write_operands(slots, text, room) })
            .unwrap_or_else(|| concat_collecting(slots)),
    )
}

/// [`js_string_concat_parts`] for two operands, the most common number. They
/// come in registers, and no loop needs its counters.
#[unsafe(no_mangle)]
pub extern "C" fn js_string_concat_two(
    left: u64,
    left_meta: u64,
    right: u64,
    right_meta: u64,
) -> f64 {
    let slots = [(left, left_meta), (right, right_meta)]
        .map(|(word, part_meta)| ConcatPartSlot { word, part_meta });
    if crate::value::is_growing_string_bits(left) {
        return append_piece(f64::from_bits(left), slots[1]);
    }
    let write = |text, room| {
        let mut written = Written::NOTHING;
        // Two texts that need no escape in JSON join to one that needs none.
        if [left, right].map(crate::value::is_heap_string_bits) == [true; 2] {
            written.flags |= STRING_FLAG_JSON_ESCAPE_FREE;
        }
        // SAFETY: `text` has `room` bytes.
        unsafe {
            written.add(slots[0], text, room)?;
            let appends = count_append(slots[0], written.len)?;
            written.add(slots[1], text, room)?;
            written.flags |= appends;
        }
        Some(written)
    };
    super::growing::switched(
        concat_in_open_block(write).unwrap_or_else(|| concat_two_collecting(slots)),
    )
}

/// The count of long appends that the result of `first + piece` carries, where
/// the text of `first` has `len` bytes (`growing::STRING_APPENDS`). `None`: the
/// count is full, so this append starts a growing string.
#[inline(always)]
fn count_append(first: ConcatPartSlot, len: usize) -> Option<u32> {
    if len < perry_abi::GROWING_STRING_MIN_BYTES {
        return Some(0);
    }
    let header = heap_header(JSValue::from_bits(first.word));
    // SAFETY: a valid heap string.
    let flags = header.map_or(0, |header| unsafe { (*header).flags });
    (flags & STRING_APPENDS != STRING_APPENDS).then(|| next_append(flags))
}

/// Whether a piece behind `text` goes into the buffer of a growing string: it
/// is one, or its count of appends is full.
#[inline(always)]
fn takes_piece_in_buffer(text: JSValue) -> bool {
    crate::value::is_growing_string_bits(text.bits())
        // SAFETY: a valid heap string.
        || heap_header(text).is_some_and(|header| unsafe {
            (*header).flags & STRING_APPENDS == STRING_APPENDS
        })
}

/// [`js_string_concat_two`] for a text that [`takes_piece_in_buffer`].
#[inline(never)]
fn append_piece(text: f64, slot: ConcatPartSlot) -> f64 {
    if !slot.is_literal() && JSValue::from_bits(slot.word).is_any_string() {
        let piece = f64::from_bits(slot.word);
        return super::growing::append_long(text, piece)
            .unwrap_or_else(|| append_piece_by_copy(text, piece));
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let text = scope.root_nanbox_f64(text);
    let piece = if slot.is_literal() {
        // SAFETY: codegen passes the address and the length of a source literal.
        let bytes = unsafe {
            std::slice::from_raw_parts(slot.word as *const u8, lit_blen(slot.part_meta) as usize)
        };
        JSValue::try_short_string(bytes).unwrap_or_else(|| {
            JSValue::string_ptr(js_string_from_bytes(bytes.as_ptr(), bytes.len() as u32))
        })
    } else {
        JSValue::string_ptr(js_jsvalue_to_string(f64::from_bits(slot.word)))
    };
    let piece = ConcatPartSlot::value(f64::from_bits(piece.bits()));
    append_piece(text.get_nanbox_f64(), piece)
}

/// The buffer of `text` is closed, or a surrogate pair can form.
#[cold]
#[inline(never)]
fn append_piece_by_copy(text: f64, piece: f64) -> f64 {
    if crate::string::with_string_value_bytes(piece, |piece| piece.is_empty()) == Some(true) {
        return text;
    }
    concat_collecting(&[text, piece].map(ConcatPartSlot::value))
}

/// Not in the open block: the block has no room, an operand is not text yet, or
/// the count of appends is full.
#[cold]
#[inline(never)]
fn concat_two_collecting(slots: [ConcatPartSlot; 2]) -> f64 {
    let text = JSValue::from_bits(slots[0].word);
    if !slots[0].is_literal() && takes_piece_in_buffer(text) {
        return append_piece(f64::from_bits(text.bits()), slots[1]);
    }
    concat_collecting(&slots)
}

/// [`js_string_concat_two`] for two values.
pub(crate) fn concat_pair(l: f64, r: f64) -> f64 {
    let [l, r] = [l, r].map(ConcatPartSlot::value);
    js_string_concat_two(l.word, l.part_meta, r.word, r.part_meta)
}

/// [`js_string_concat_parts`] for operands that are all values.
#[cfg(test)]
pub(super) fn concat_values(values: &[f64]) -> f64 {
    debug_assert!(values.len() <= MAX_PARTS);
    let mut slots = [ConcatPartSlot::value(0.0); MAX_PARTS];
    for (slot, value) in slots.iter_mut().zip(values) {
        *slot = ConcatPartSlot::value(*value);
    }
    js_string_concat_parts(slots.as_ptr(), values.len() as i32)
}

/// The header of a heap string. `None` for a growing string too: a header of
/// one can allocate, and the writer holds the free end of the block.
#[inline(always)]
pub(super) fn heap_header(value: JSValue) -> Option<*const StringHeader> {
    let header = (value.bits() & crate::value::POINTER_MASK) as *const StringHeader;
    (crate::value::is_heap_string_bits(value.bits()) && is_valid_string_ptr(header))
        .then_some(header)
}

/// The text of `undefined`, `null` and the booleans.
#[inline(always)]
pub(super) fn word_text(value: JSValue) -> Option<&'static [u8]> {
    match value.bits() {
        TAG_UNDEFINED => Some(b"undefined"),
        TAG_NULL => Some(b"null"),
        TAG_TRUE => Some(b"true"),
        TAG_FALSE => Some(b"false"),
        _ => None,
    }
}

/// Write the text at the free end of the open nursery block, then allocate the
/// bytes that were written. Nothing here can collect, so the operands stay
/// where they are. `None`: write the result another way.
#[inline(always)]
fn concat_in_open_block(write: impl FnOnce(*mut u8, usize) -> Option<Written>) -> Option<f64> {
    let cell = crate::arena::open_cell()?;
    // Eight bytes stay for the zeros behind the text.
    let room = cell.room.checked_sub(STRING_HEADER_SIZE + 8)?;
    // SAFETY: the cell has `room + 8` bytes behind the header, and nothing is
    // allocated before the claim.
    unsafe {
        let text = cell.payload().add(STRING_HEADER_SIZE);
        let written = write(text, room)?;
        if let Some(inline) = inline_string(text, &written) {
            return Some(inline);
        }
        // The alignment padding is part of the cell
        // (`zero_alignment_padding_tail`).
        // GC_STORE_AUDIT(POINTER_FREE): bytes behind the text, not yet allocated.
        text.add(written.len).cast::<u64>().write_unaligned(0);
        let header = cell.claim(STRING_HEADER_SIZE + written.len, crate::gc::GC_TYPE_STRING);
        Some(finish(header.cast(), &written, written.len, 0))
    }
}

/// The block has no room, the result is large, or an operand needs the shared
/// ToString: turn every value into a rooted string, allocate the exact length,
/// and write.
#[cold]
#[inline(never)]
fn concat_collecting(slots: &[ConcatPartSlot]) -> f64 {
    let scope = crate::gc::RuntimeHandleScope::new();
    let rooted = RootedTexts::new(&scope, slots);
    let texts = &rooted.current()[..slots.len()];
    let len = checked_length(texts);
    // SAFETY: both texts have the room that is passed.
    unsafe {
        if len <= SHORT_STRING_MAX_LEN {
            let mut text = [0u8; SHORT_STRING_MAX_LEN];
            let written = write_operands(texts, text.as_mut_ptr(), len).expect(FITS);
            if let Some(inline) = inline_string(text.as_ptr(), &written) {
                return inline;
            }
        }
        let (header, text) = string_storage_alloc(len as u32);
        // Read again: the allocation can move the texts.
        let texts = &rooted.current()[..slots.len()];
        let mut written = write_operands(texts, text, len).expect(FITS);
        if let [first, _] = texts {
            let first_len = checked_length(std::slice::from_ref(first));
            written.flags |= count_append(*first, first_len).unwrap_or(0);
        }
        finish(header, &written, len, 0)
    }
}

/// The operands with every value turned into a rooted string.
pub(super) struct RootedTexts<'s> {
    slots: &'s [ConcatPartSlot],
    handles: [Option<crate::gc::RuntimeHandle<'s>>; MAX_PARTS],
}

impl<'s> RootedTexts<'s> {
    pub(super) fn new(
        scope: &'s crate::gc::RuntimeHandleScope,
        slots: &'s [ConcatPartSlot],
    ) -> Self {
        let mut handles = [None; MAX_PARTS];
        for (handle, slot) in handles.iter_mut().zip(slots) {
            if !slot.is_literal() {
                *handle = Some(scope.root_nanbox_u64(slot.word));
            }
        }
        for handle in handles.iter().flatten() {
            let mut text = js_jsvalue_to_string(handle.get_nanbox_f64());
            if !is_valid_string_ptr(text) {
                text = js_string_from_bytes(b"".as_ptr(), 0);
            }
            handle.set_nanbox_u64(JSValue::string_ptr(text).bits());
        }
        Self { slots, handles }
    }

    /// The operands at their present addresses, until the next allocation. The
    /// array is longer than the operands are.
    pub(super) fn current(&self) -> [ConcatPartSlot; MAX_PARTS] {
        let mut texts = [ConcatPartSlot::value(0.0); MAX_PARTS];
        for ((text, slot), handle) in texts.iter_mut().zip(self.slots).zip(&self.handles) {
            *text = handle.map_or(*slot, |h| ConcatPartSlot::value(h.get_nanbox_f64()));
        }
        texts
    }
}

/// The byte length of the result of literals and heap strings. An over-long
/// result throws here, before any storage is reserved.
pub(super) fn checked_length(texts: &[ConcatPartSlot]) -> usize {
    let (mut len, mut units) = (0, 0);
    for slot in texts {
        let (operand_len, operand_units) = if slot.is_literal() {
            (lit_blen(slot.part_meta), lit_units(slot.part_meta))
        } else {
            let header = JSValue::from_bits(slot.word).as_string_ptr();
            unsafe { ((*header).byte_len, (*header).utf16_len) }
        };
        len += operand_len as usize;
        units += operand_units as usize;
    }
    super::check_string_length(units);
    len
}

pub(super) struct Written {
    pub(super) len: usize,
    pub(super) units: usize,
    pub(super) flags: u32,
}

impl Written {
    pub(super) const NOTHING: Self = Self {
        len: 0,
        units: 0,
        flags: STRING_FLAG_WTF8_VALIDATED,
    };

    /// Write the text of one more operand. `None`: it does not fit `room`, or it
    /// needs the shared ToString.
    ///
    /// # Safety
    /// `text` has `room` bytes, and `self` describes their start.
    #[inline(always)]
    pub(super) unsafe fn add(
        &mut self,
        slot: ConcatPartSlot,
        text: *mut u8,
        room: usize,
    ) -> Option<()> {
        let value = JSValue::from_bits(slot.word);
        let out = text.add(self.len);
        let left = room - self.len;
        // A literal, a number and a word are valid UTF-8 without a surrogate,
        // so only a string changes the flags, and only when it is not empty.
        let (len, units) = if slot.is_literal() {
            let len = lit_blen(slot.part_meta) as usize;
            if len > left {
                return None;
            }
            copy_bytes_small(slot.word as *const u8, out, len);
            (len, lit_units(slot.part_meta) as usize)
        } else if let Some(header) = heap_header(value) {
            if (*header).byte_len as usize > left {
                return None;
            }
            let len = (*header).byte_len as usize;
            copy_bytes_small(string_data(header), out, len);
            if len != 0 {
                self.flags = combine_string_flags(self.flags, (*header).flags);
            }
            (len, (*header).utf16_len as usize)
        } else if value.is_number() {
            if left < 32 {
                return None;
            }
            let len = format_number_into(f64::from_bits(slot.word), &mut *out.cast());
            (len, len)
        } else if let Some(word) = word_text(value) {
            if word.len() > left {
                return None;
            }
            copy_bytes_small(word.as_ptr(), out, word.len());
            (word.len(), word.len())
        } else {
            if !value.is_short_string() || left < 8 {
                return None;
            }
            let (len, bytes) = short_string_parts(slot.word);
            // GC_STORE_AUDIT(POINTER_FREE): the bytes of an inline string.
            out.cast::<u64>().write_unaligned(bytes.to_le());
            let mut units = len;
            if bytes & HIGH_BITS != 0 {
                let flags;
                (units, flags) = raw_string_metadata(out, len);
                self.flags = combine_string_flags(self.flags, flags);
            }
            (len as usize, units as usize)
        };
        self.len += len;
        self.units += units;
        Some(())
    }
}

/// [`write_operands`] with the room of [`checked_length`] or more.
pub(super) const FITS: &str = "the room covers every operand";

/// Write the text of the operands one after another at `text`. `None`: an
/// operand does not fit `room`, or it needs the shared ToString.
///
/// # Safety
/// `text` has `room` bytes.
#[inline(always)]
pub(super) unsafe fn write_operands(
    slots: &[ConcatPartSlot],
    text: *mut u8,
    room: usize,
) -> Option<Written> {
    let mut written = Written::NOTHING;
    for slot in slots {
        written.add(*slot, text, room)?;
    }
    Some(written)
}

/// The text as an inline string, when it is ASCII and fits.
///
/// # Safety
/// `text` is what `written` describes, in at least `SHORT_STRING_MAX_LEN`
/// readable bytes.
#[inline(always)]
unsafe fn inline_string(text: *const u8, written: &Written) -> Option<f64> {
    let len = written.len;
    if len > SHORT_STRING_MAX_LEN || written.units != len {
        return None;
    }
    // Byte by byte: a word load would wait for the short stores that have just
    // written the text. Always five, and then a mask: the length varies too much
    // for a branch.
    let mut bytes = 0u64;
    for i in 0..SHORT_STRING_MAX_LEN {
        bytes |= u64::from(*text.add(i)) << (i * 8);
    }
    bytes &= (1 << (len * 8)) - 1;
    (bytes & HIGH_BITS == 0).then(|| {
        f64::from_bits(SHORT_STRING_TAG | ((len as u64) << SHORT_STRING_LEN_SHIFT) | bytes)
    })
}

/// The value of the fresh string cell `header`, whose text is `written`.
///
/// # Safety
/// The cell has room for `capacity` bytes of text.
#[inline(always)]
pub(super) unsafe fn finish(
    header: *mut StringHeader,
    written: &Written,
    capacity: usize,
    refcount: u32,
) -> f64 {
    init_string_header(
        header,
        written.units as u32,
        written.len as u32,
        capacity as u32,
        refcount,
        written.flags,
    );
    // The call above leaves out the count of appends.
    if written.flags & STRING_APPENDS != 0 {
        (*header).flags = written.flags;
    }
    // Two lone surrogates that meet become one character, in a new string.
    let string = if written.flags & STRING_FLAG_HAS_LONE_SURROGATES != 0 {
        canonicalize_surrogate_pairs(header)
    } else {
        header
    };
    f64::from_bits(JSValue::string_ptr(string).bits())
}

#[cfg(test)]
#[path = "concat_parts_tests.rs"]
mod tests;
