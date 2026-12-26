//! Concatenation of any number of operands.
//!
//! An operand is a value or a source literal. Codegen knows a literal's bytes
//! and lengths, so it passes them as constants instead of a heap string.
//!
//! One function, [`write_operands`], writes the text. It writes to where the
//! result will stay: the free end of the open nursery block, or a cell that
//! was allocated first when the block has no room.
//!
//! `js_string_concat_lit_value_box` is the two-operand `"literal" + number`
//! form and consults the process concat memo exactly where
//! `concat_formatted_number` does.

use super::concat::{
    canonicalize_surrogate_pairs, concat_memo_admit, concat_memo_insert, concat_memo_lookup,
    concat_memo_note_hit, concat_memo_should_probe, concat_memo_slot_and_tag, copy_bytes_small,
    fast_itoa_u32, format_number_into, js_string_concat, CONCAT_MEMO_MAX_BYTES,
};
use super::*;
use crate::value::{
    js_jsvalue_to_string, JSValue, SHORT_STRING_DATA_MASK, SHORT_STRING_LEN_SHIFT,
    SHORT_STRING_MAX_LEN, SHORT_STRING_TAG, TAG_FALSE, TAG_NULL, TAG_TRUE, TAG_UNDEFINED,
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

    fn is_literal(self) -> bool {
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
fn lit_blen(meta: u64) -> u32 {
    meta as u32
}

#[inline(always)]
fn lit_units(meta: u64) -> u32 {
    ((meta >> 32) & 0x7FFF_FFFF) as u32
}

/// `js_string_concat_lit_value_box` only: the literal's own header would pass
/// `concat_formatted_number`'s memo admission. Today a literal that lives in
/// the program image carries static header flags (`perry_image_literal_*`),
/// which fail that test, so the memo is consulted for a literal prefix only in
/// a build whose literals are created at run time. Codegen knows which build it
/// is emitting and sets this bit accordingly; the runtime does not guess.
pub const CONCAT_LIT_MEMO_ELIGIBLE: u64 = 1 << 63;

crate::cteval!(pure);
/// The string of `n` operands, inline when it is at most five ASCII bytes and
/// a fresh shared (`refcount == 0`) heap string otherwise.
///
/// Codegen has converted every operand whose conversion can run user code or
/// throw.
#[unsafe(no_mangle)]
pub extern "C" fn js_string_concat_parts(parts: *const ConcatPartSlot, n: i32) -> f64 {
    // SAFETY: codegen passes `n` initialized slots.
    concat_operands(n.max(0) as usize, |i| unsafe { *parts.add(i) })
}

/// [`js_string_concat_parts`] for operands that are all values.
pub(crate) fn concat_values(values: &[f64]) -> f64 {
    concat_operands(values.len(), |i| ConcatPartSlot::value(values[i]))
}

#[inline(always)]
pub(super) fn concat_operands(n: usize, operand: impl Fn(usize) -> ConcatPartSlot + Copy) -> f64 {
    let n = n.min(MAX_PARTS);
    concat_in_open_block(n, operand).unwrap_or_else(|| concat_collecting(n, operand))
}

/// The room to give an operand's text: exact for a literal and a heap string,
/// an upper bound for the kinds that need no conversion. `None`: another kind.
#[inline(always)]
fn text_room(operand: ConcatPartSlot) -> Option<usize> {
    if operand.is_literal() {
        return Some(lit_blen(operand.part_meta) as usize);
    }
    let value = JSValue::from_bits(operand.word);
    if value.is_string() {
        let header = value.as_string_ptr();
        return is_valid_string_ptr(header).then(|| unsafe { (*header).byte_len } as usize);
    }
    if value.is_number() {
        return Some(32);
    }
    (value.is_short_string() || word_text(value).is_some()).then_some(9)
}

/// [`text_room`] of all operands together.
#[inline(always)]
pub(super) fn total_room(n: usize, operand: impl Fn(usize) -> ConcatPartSlot) -> Option<usize> {
    let mut room = 0;
    for i in 0..n {
        room += text_room(operand(i))?;
    }
    Some(room)
}

/// The text of `undefined`, `null` and the booleans.
#[inline(always)]
fn word_text(value: JSValue) -> Option<&'static [u8]> {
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
fn concat_in_open_block(n: usize, operand: impl Fn(usize) -> ConcatPartSlot + Copy) -> Option<f64> {
    let room = total_room(n, operand)?;
    // Eight more bytes for the zeros behind the text.
    let cell = crate::arena::open_cell(STRING_HEADER_SIZE + room + 8)?;
    // SAFETY: the cell has `room + 8` bytes behind the header, `room` covers
    // every operand, and nothing is allocated before the claim.
    unsafe {
        let text = cell.payload().add(STRING_HEADER_SIZE);
        let written = write_operands(n, operand, text);
        if let Some(inline) = inline_string(text, &written) {
            return Some(inline);
        }
        super::check_string_length(written.units);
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
fn concat_collecting(n: usize, operand: impl Fn(usize) -> ConcatPartSlot + Copy) -> f64 {
    let scope = crate::gc::RuntimeHandleScope::new();
    let handles = root_texts(&scope, n, operand);
    let current = |i: usize| rooted_operand(&handles, operand, i);
    let len = checked_length(n, current);
    // SAFETY: a heap string and a literal write exactly their length.
    unsafe {
        if len <= SHORT_STRING_MAX_LEN {
            let mut text = [0u8; SHORT_STRING_MAX_LEN];
            let written = write_operands(n, current, text.as_mut_ptr());
            if let Some(inline) = inline_string(text.as_ptr(), &written) {
                return inline;
            }
        }
        let (header, text) = string_storage_alloc(len as u32);
        let written = write_operands(n, current, text);
        finish(header, &written, len, 0)
    }
}

pub(super) type RootedTexts<'s> = [Option<crate::gc::RuntimeHandle<'s>>; MAX_PARTS];

/// Turn every value operand into a string rooted in `scope`.
pub(super) fn root_texts<'s>(
    scope: &'s crate::gc::RuntimeHandleScope,
    n: usize,
    operand: impl Fn(usize) -> ConcatPartSlot,
) -> RootedTexts<'s> {
    let mut handles = [None; MAX_PARTS];
    for i in 0..n {
        let slot = operand(i);
        if !slot.is_literal() {
            handles[i] = Some(scope.root_nanbox_u64(slot.word));
        }
    }
    for handle in handles.iter().flatten() {
        let mut text = js_jsvalue_to_string(handle.get_nanbox_f64());
        if !is_valid_string_ptr(text) {
            text = js_string_from_bytes(b"".as_ptr(), 0);
        }
        handle.set_nanbox_u64(JSValue::string_ptr(text).bits());
    }
    handles
}

/// Operand `i` as [`root_texts`] left it, at its present address.
pub(super) fn rooted_operand(
    handles: &RootedTexts<'_>,
    operand: impl Fn(usize) -> ConcatPartSlot,
    i: usize,
) -> ConcatPartSlot {
    match handles[i] {
        Some(handle) => ConcatPartSlot::value(handle.get_nanbox_f64()),
        None => operand(i),
    }
}

/// The byte length of the result of literals and heap strings. An over-long
/// result throws here, before any storage is reserved.
pub(super) fn checked_length(n: usize, operand: impl Fn(usize) -> ConcatPartSlot + Copy) -> usize {
    let mut units = 0;
    for i in 0..n {
        let slot = operand(i);
        units += if slot.is_literal() {
            lit_units(slot.part_meta) as usize
        } else {
            unsafe { (*JSValue::from_bits(slot.word).as_string_ptr()).utf16_len as usize }
        };
    }
    super::check_string_length(units);
    total_room(n, operand).expect("every operand is a literal or a heap string")
}

pub(super) struct Written {
    pub(super) len: usize,
    pub(super) units: usize,
    pub(super) flags: u32,
}

/// Write the text of the operands one after another at `text`.
///
/// # Safety
/// `text` has [`text_room`] for every operand, which must not be `None`.
#[inline(always)]
pub(super) unsafe fn write_operands(
    n: usize,
    operand: impl Fn(usize) -> ConcatPartSlot,
    text: *mut u8,
) -> Written {
    let mut written = Written {
        len: 0,
        units: 0,
        flags: STRING_FLAG_WTF8_VALIDATED,
    };
    for i in 0..n {
        let slot = operand(i);
        let value = JSValue::from_bits(slot.word);
        let out = text.add(written.len);
        // A literal, a number and a word are valid UTF-8 without a surrogate,
        // so only a string changes the flags, and only when it is not empty.
        let (len, units) = if slot.is_literal() {
            let len = lit_blen(slot.part_meta) as usize;
            copy_bytes_small(slot.word as *const u8, out, len);
            (len, lit_units(slot.part_meta) as usize)
        } else if value.is_string() {
            let header = value.as_string_ptr();
            let len = (*header).byte_len as usize;
            copy_bytes_small(string_data(header), out, len);
            if len != 0 {
                written.flags = combine_string_flags(written.flags, (*header).flags);
            }
            (len, (*header).utf16_len as usize)
        } else if value.is_number() {
            let len = format_number_into(f64::from_bits(slot.word), &mut *out.cast());
            (len, len)
        } else if let Some(word) = word_text(value) {
            copy_bytes_small(word.as_ptr(), out, word.len());
            (word.len(), word.len())
        } else {
            let bytes = slot.word & SHORT_STRING_DATA_MASK;
            // GC_STORE_AUDIT(POINTER_FREE): the bytes of an inline string.
            out.cast::<u64>().write_unaligned(bytes.to_le());
            let len = value.short_string_len();
            if bytes & HIGH_BITS == 0 {
                (len, len)
            } else {
                let (units, flags) = raw_string_metadata(out, len as u32);
                written.flags = combine_string_flags(written.flags, flags);
                (len, units as usize)
            }
        };
        written.len += len;
        written.units += units;
    }
    written
}

/// The text as an inline string, when it is ASCII and fits.
///
/// # Safety
/// `text` is what `written` describes.
#[inline(always)]
unsafe fn inline_string(text: *const u8, written: &Written) -> Option<f64> {
    let len = written.len;
    if len > SHORT_STRING_MAX_LEN || written.units != len {
        return None;
    }
    // Byte by byte: a word load would wait for the short stores that have just
    // written the text.
    let mut bytes = 0u64;
    for i in 0..len {
        bytes |= u64::from(*text.add(i)) << (i * 8);
    }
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
    // Two lone surrogates that meet become one character, in a new string.
    let string = if written.flags & STRING_FLAG_HAS_LONE_SURROGATES != 0 {
        canonicalize_surrogate_pairs(header)
    } else {
        header
    };
    f64::from_bits(JSValue::string_ptr(string).bits())
}

/// NaN-box-returning `"literal" + value` for a non-empty ASCII source literal,
/// the literal-operand twin of `js_string_concat_value_box`: the same answers
/// (SSO immediate for an exact-u32 result of at most five ASCII bytes, heap
/// `STRING_TAG` otherwise), the same memo consultation, minus the per-call
/// validation of a prefix codegen already knows. The literal is ASCII, so
/// `meta`'s UTF-16 length equals its byte length; bit 63 is
/// [`CONCAT_LIT_MEMO_ELIGIBLE`].
#[unsafe(no_mangle)]
pub extern "C" fn js_string_concat_lit_value_box(lit: *const u8, meta: u64, value: f64) -> f64 {
    let prefix_blen = lit_blen(meta) as usize;
    let bits = value.to_bits();
    if crate::value::JSValue::from_bits(bits).is_number() {
        let mut num_buf = [0u8; 32];
        let exact_u32 = (0.0..=u32::MAX as f64).contains(&value) && (value as u32) as f64 == value;
        let num_len = if exact_u32 {
            fast_itoa_u32(value as u32, &mut num_buf)
        } else {
            format_number_into(value, &mut num_buf)
        };
        // Same admission as `js_string_concat_value_box`: only an exact u32
        // can become an inline string.
        if exact_u32
            && prefix_blen < crate::value::SHORT_STRING_MAX_LEN
            && prefix_blen + num_len <= crate::value::SHORT_STRING_MAX_LEN
        {
            let mut sso = [0u8; crate::value::SHORT_STRING_MAX_LEN];
            unsafe {
                copy_bytes_small(lit, sso.as_mut_ptr(), prefix_blen);
                copy_bytes_small(num_buf.as_ptr(), sso.as_mut_ptr().add(prefix_blen), num_len);
            }
            return f64::from_bits(
                crate::value::JSValue::short_string_unchecked(&sso[..prefix_blen + num_len]).bits(),
            );
        }
        let ptr = concat_literal_formatted_number(lit, meta, &num_buf, num_len);
        return f64::from_bits(crate::value::js_nanbox_string(ptr as i64).to_bits());
    }
    // Not a number: ToString the value first (it may run user code and
    // collect), root that text, then build the prefix string and join.
    let value_str = crate::value::js_jsvalue_to_string(value);
    let scope = crate::gc::RuntimeHandleScope::new();
    let value_handle = scope.root_string_ptr(value_str);
    let prefix = crate::string::js_string_from_bytes_known_utf16(
        lit,
        prefix_blen as u32,
        lit_units(meta),
        STRING_FLAG_WTF8_VALIDATED,
    );
    let joined = value_handle.with_const_ptr::<StringHeader, _>(|value_handle_ptr| {
        js_string_concat(prefix, value_handle_ptr)
    });
    f64::from_bits(crate::value::js_nanbox_string(joined as i64).to_bits())
}

/// `concat_formatted_number` for a literal prefix: the identical memo
/// protocol, with the prefix facts (ASCII, no surrogates, length) taken from
/// codegen instead of validated per call.
fn concat_literal_formatted_number(
    lit: *const u8,
    meta: u64,
    num_buf: &[u8; 32],
    num_len: usize,
) -> *mut StringHeader {
    let prefix_blen = lit_blen(meta) as usize;
    let total_blen = prefix_blen + num_len;
    let memoizable = meta & CONCAT_LIT_MEMO_ELIGIBLE != 0
        && total_blen <= CONCAT_MEMO_MAX_BYTES as usize
        && concat_memo_should_probe();
    let mut memo_buf = [0u8; CONCAT_MEMO_MAX_BYTES as usize];
    let mut memo_slot = 0usize;
    let mut memo_admitted = false;
    if memoizable {
        unsafe {
            copy_bytes_small(lit, memo_buf.as_mut_ptr(), prefix_blen);
            copy_bytes_small(
                num_buf.as_ptr(),
                memo_buf.as_mut_ptr().add(prefix_blen),
                num_len,
            );
        }
        let bytes = &memo_buf[..total_blen];
        let (slot, tag) = concat_memo_slot_and_tag(bytes);
        memo_slot = slot;
        let hit = concat_memo_lookup(memo_slot, bytes);
        if !hit.is_null() {
            concat_memo_note_hit();
            return hit;
        }
        memo_admitted = concat_memo_admit(memo_slot, tag);
    }
    // Prefer the open nursery block; a refusal needs no root because the
    // prefix is rodata and the digits are on the stack.
    super::check_string_length(total_blen);
    let (result, data) = match string_storage_alloc_no_collect(total_blen as u32) {
        Some(allocated) => allocated,
        None => string_storage_alloc(total_blen as u32),
    };
    unsafe {
        // `concat_formatted_number` copies the prefix header's flags; a source
        // literal's are the validated proof alone.
        init_string_header(
            result,
            total_blen as u32,
            total_blen as u32,
            total_blen as u32,
            0,
            STRING_FLAG_WTF8_VALIDATED,
        );
        copy_bytes_small(lit, data, prefix_blen);
        copy_bytes_small(num_buf.as_ptr(), data.add(prefix_blen), num_len);
    }
    if memoizable && memo_admitted {
        concat_memo_insert(memo_slot, result);
    }
    result
}

#[cfg(test)]
#[path = "concat_parts_tests.rs"]
mod tests;
