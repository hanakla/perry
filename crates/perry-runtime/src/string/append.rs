//! Append to a string that one binding owns (`s += x`, `s = s + a + b`).
//!
//! A string with `refcount == 1` has one owner, so its text can grow in place.
//! A string that does not fit is copied once into a cell of twice its length,
//! so a loop that builds a string copies each byte a constant number of times.

use super::concat::{canonicalize_surrogate_pairs, copy_bytes_small};
use super::concat_boundary::canonicalize_concat_boundary;
use super::concat_parts::{
    checked_length, finish, js_string_concat_parts, lit_blen, word_text, write_operands,
    ConcatPartSlot, RootedTexts, Written, FITS, MAX_PARTS,
};
use super::*;
use crate::value::{
    is_reference_bits, js_add_throw_if_symbol, js_to_primitive_default_for_add, JSValue,
};

/// The first of `n` operands with the others appended. The first is an owner
/// read of the binding that the result is assigned to.
#[unsafe(no_mangle)]
pub extern "C" fn js_string_append_chain(parts: *const ConcatPartSlot, n: i32) -> f64 {
    debug_assert!((2..=MAX_PARTS as i32).contains(&n));
    // SAFETY: codegen passes `n` initialized slots.
    let slots = unsafe { std::slice::from_raw_parts(parts, n as usize) };
    let first = JSValue::from_bits(slots[0].word);
    // An empty string is not worth a reserve: most stay short. A value of
    // another kind is behind a wrong annotation.
    if !first.is_string()
        || !is_valid_string_ptr(first.as_string_ptr())
        || unsafe { (*first.as_string_ptr()).byte_len } == 0
    {
        if needs_conversion(slots) {
            return append_converted(slots);
        }
        return js_string_concat_parts(parts, n);
    }
    append_in_place(slots)
        .or_else(|| {
            let capacity = with_reserve(total_room(slots)?);
            let cell = string_storage_alloc_no_collect(capacity as u32)?;
            // SAFETY: the cell has the capacity, and nothing has moved.
            Some(unsafe { write_owned(slots, cell, capacity) })
        })
        .unwrap_or_else(|| append_collecting(slots))
}

/// `dest` with `src` appended. Both are valid heap strings.
#[unsafe(no_mangle)]
pub extern "C" fn js_string_append_known_heap(
    dest: *mut StringHeader,
    src: *const StringHeader,
) -> *mut StringHeader {
    unsafe {
        if (*src).byte_len == 0 {
            return dest;
        }
        // A source with an owner would get a second one here, and an append
        // through either would change the other.
        if (*dest).byte_len == 0 && (*src).refcount != 1 {
            return src as *mut StringHeader;
        }
        // Both kinds are known here, so the text is copied without asking.
        let grown = grow_in_place(dest, true, |text, room| {
            let len = (*src).byte_len as usize;
            (len <= room).then(|| {
                copy_bytes_small(string_data(src), text, len);
                Written {
                    len,
                    units: (*src).utf16_len as usize,
                    flags: (*src).flags,
                }
            })
        });
        if let Some(grown) = grown {
            return grown;
        }
    }
    let strings = [dest, src.cast_mut()]
        .map(|string| ConcatPartSlot::value(f64::from_bits(JSValue::string_ptr(string).bits())));
    let joined = js_string_append_chain(strings.as_ptr(), 2);
    let value = JSValue::from_bits(joined.to_bits());
    if value.is_string() {
        return value.as_string_ptr() as *mut StringHeader;
    }
    js_string_materialize_to_heap(joined)
}

/// Write the operands behind the text of the first one. `None`: it has another
/// owner or no room, or an operand is not text.
#[inline(always)]
fn append_in_place(slots: &[ConcatPartSlot]) -> Option<f64> {
    let dest = JSValue::from_bits(slots[0].word).as_string_ptr() as *mut StringHeader;
    // SAFETY: `dest` is a valid heap string.
    let joined = unsafe {
        grow_in_place(dest, slots.len() == 2, |text, room| {
            write_operands(&slots[1..], text, room)
        })?
    };
    Some(f64::from_bits(JSValue::string_ptr(joined).bits()))
}

/// Let `write` put text behind the text of `dest`, and make it part of `dest`.
/// `None`: `dest` has another owner, or `write` found no room.
///
/// `write` can read `dest` itself: its text is in front of the bytes that are
/// written, and its header does not change before.
///
/// # Safety
/// `dest` is a valid heap string, and `write` stays in the room it is given.
#[inline(always)]
unsafe fn grow_in_place(
    dest: *mut StringHeader,
    one_operand: bool,
    write: impl FnOnce(*mut u8, usize) -> Option<Written>,
) -> Option<*mut StringHeader> {
    if (*dest).refcount != 1 {
        return None;
    }
    let len = (*dest).byte_len as usize;
    let room = (*dest).capacity as usize - len;
    let written = write(string_data(dest).cast_mut().add(len), room)?;
    let units = (*dest).utf16_len as usize + written.units;
    // Throws while the header still describes the old text.
    super::check_string_length(units);
    (*dest).byte_len = (len + written.len) as u32;
    (*dest).utf16_len = units as u32;
    (*dest).flags = combine_string_flags((*dest).flags, written.flags);
    // Only an operand with a lone surrogate can complete a pair. One operand
    // can do so only where it meets the old text.
    Some(if written.flags & STRING_FLAG_HAS_LONE_SURROGATES == 0 {
        dest
    } else if one_operand {
        canonicalize_concat_boundary(dest, len as u32)
    } else {
        canonicalize_surrogate_pairs(dest)
    })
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
fn total_room(slots: &[ConcatPartSlot]) -> Option<usize> {
    let mut room = 0;
    for slot in slots {
        room += text_room(*slot)?;
    }
    Some(room)
}

/// The capacity of a copy that later appends grow in place.
#[inline(always)]
fn with_reserve(room: usize) -> usize {
    (room * 2).max(32)
}

/// Write the operands into a new cell with one owner.
///
/// # Safety
/// `cell` is a fresh string cell of `capacity` bytes, which cover every operand.
#[inline(always)]
unsafe fn write_owned(
    slots: &[ConcatPartSlot],
    (header, text): (*mut StringHeader, *mut u8),
    capacity: usize,
) -> f64 {
    let written = write_operands(slots, text, capacity).expect(FITS);
    finish(header, &written, capacity, 1)
}

/// Whether an operand behind the first one is an object or a Symbol.
#[inline]
fn needs_conversion(slots: &[ConcatPartSlot]) -> bool {
    slots[1..]
        .iter()
        .any(|slot| !slot.is_literal() && is_reference_bits(slot.word))
}

/// Append after converting each operand in order as `+` does: ToPrimitive with
/// the default hint, and a throw for a Symbol.
///
/// A conversion runs user code. That can append to the first operand, which
/// grows it in place, and can keep the grown string: the append starts from a
/// copy of the text from before.
#[cold]
#[inline(never)]
fn append_converted(slots: &[ConcatPartSlot]) -> f64 {
    let units = |value: f64| {
        let value = JSValue::from_bits(value.to_bits());
        let string = value.is_string().then(|| value.as_string_ptr())?;
        is_valid_string_ptr(string).then(|| (string, unsafe { (*string).utf16_len }))
    };
    let scope = crate::gc::RuntimeHandleScope::new();
    let mut handles = [None; MAX_PARTS];
    for (handle, slot) in handles.iter_mut().zip(slots) {
        if !slot.is_literal() {
            *handle = Some(scope.root_nanbox_u64(slot.word));
        }
    }
    let before = units(f64::from_bits(slots[0].word));
    for handle in handles[1..].iter().flatten() {
        let value = handle.get_nanbox_f64();
        if is_reference_bits(value.to_bits()) {
            // SAFETY: both take any value.
            unsafe {
                let primitive = js_to_primitive_default_for_add(value);
                js_add_throw_if_symbol(primitive);
                handle.set_nanbox_f64(primitive);
            }
        }
    }
    if let (Some(first), Some((_, before))) = (handles[0], before) {
        if let Some((string, now)) = units(first.get_nanbox_f64()) {
            if now != before {
                let text = js_string_slice(string, 0, before as i32);
                first.set_nanbox_u64(JSValue::string_ptr(text).bits());
            }
        }
    }
    let mut converted = [ConcatPartSlot::value(0.0); MAX_PARTS];
    for ((value, slot), handle) in converted.iter_mut().zip(slots).zip(&handles) {
        *value = handle.map_or(*slot, |h| ConcatPartSlot::value(h.get_nanbox_f64()));
    }
    js_string_append_chain(converted.as_ptr(), slots.len() as i32)
}

/// An operand needs a conversion or the shared ToString, or the open block has
/// no room.
#[cold]
#[inline(never)]
fn append_collecting(slots: &[ConcatPartSlot]) -> f64 {
    if needs_conversion(slots) {
        return append_converted(slots);
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let rooted = RootedTexts::new(&scope, slots);
    let texts = &rooted.current()[..slots.len()];
    if let Some(joined) = append_in_place(texts) {
        return joined;
    }
    let capacity = with_reserve(checked_length(texts));
    let cell = string_storage_alloc(capacity as u32);
    // SAFETY: the cell has the capacity. The texts are read after the
    // allocation, which can move them.
    unsafe { write_owned(&rooted.current()[..slots.len()], cell, capacity) }
}
