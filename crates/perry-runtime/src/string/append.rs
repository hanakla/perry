//! Append to a string that one binding owns (`s += x`, `s = s + a + b`).
//!
//! A string with `refcount == 1` has one owner, so its text can grow in place.
//! A string that does not fit is copied once into a cell of twice its length,
//! so a loop that builds a string copies each byte a constant number of times.

use super::concat::{canonicalize_surrogate_pairs, copy_bytes_small};
use super::concat_boundary::canonicalize_concat_boundary;
use super::concat_parts::{
    ConcatPartSlot, FITS, MAX_PARTS, RootedTexts, Written, checked_length, finish,
    js_string_concat_parts, lit_blen, word_text, write_operands,
};
use super::*;
use crate::value::JSValue;

/// The first of `n` operands with the others appended. The first is an owner
/// read of the binding that the result is assigned to. Codegen has converted
/// every operand whose conversion can run user code or throw.
#[unsafe(no_mangle)]
pub extern "C" fn js_string_append_chain(parts: *const ConcatPartSlot, n: i32) -> f64 {
    debug_assert!((2..=MAX_PARTS as i32).contains(&n));
    // SAFETY: codegen passes `n` initialized slots.
    let slots = unsafe { std::slice::from_raw_parts(parts, n as usize) };
    append_short_text(slots).unwrap_or_else(|| append_general(slots))
}

/// Not a part of [`js_string_append_chain`]: a short text would pay for its
/// frame.
#[inline(never)]
fn append_general(slots: &[ConcatPartSlot]) -> f64 {
    let first = JSValue::from_bits(slots[0].word);
    // An empty string is not worth a reserve: most stay short. A value of
    // another kind is behind a wrong annotation.
    if !first.is_string()
        || !is_valid_string_ptr(first.as_string_ptr())
        || unsafe { (*first.as_string_ptr()).byte_len } == 0
    {
        return only_text(slots)
            .unwrap_or_else(|| js_string_concat_parts(slots.as_ptr(), slots.len() as i32));
    }
    append_in_place(slots).unwrap_or_else(|| append_copying(slots))
}

/// Grow the first operand by a heap string that is copied without a call.
#[inline(always)]
fn append_short_text(slots: &[ConcatPartSlot]) -> Option<f64> {
    let [dest, text] = slots else {
        return None;
    };
    let [dest, text] = [dest, text].map(|slot| JSValue::from_bits(slot.word));
    if !dest.is_string() || !text.is_string() {
        return None;
    }
    let (dest, source) = (dest.as_string_ptr().cast_mut(), text.as_string_ptr());
    if !is_valid_string_ptr(dest) || !is_valid_string_ptr(source) {
        return None;
    }
    // SAFETY: both are valid heap strings.
    let joined = unsafe {
        let (free, room) = free_text(dest)?;
        let written = Written {
            len: (*source).byte_len as usize,
            units: (*source).utf16_len as usize,
            flags: (*source).flags,
        };
        let is_short = (1..=room.min(15)).contains(&written.len);
        if !is_short || written.flags & STRING_FLAG_HAS_LONE_SURROGATES != 0 {
            return None;
        }
        copy_bytes_small(string_data(source), free, written.len);
        grow(dest, true, &written)
    };
    Some(f64::from_bits(JSValue::string_ptr(joined).bits()))
}

/// The second of two operands when the first is an empty string and the second
/// is a string. A string with an owner is copied: an append through either
/// name would change the other.
fn only_text(slots: &[ConcatPartSlot]) -> Option<f64> {
    let [first, second] = slots else {
        return None;
    };
    let [empty, text] = [first, second].map(|slot| JSValue::from_bits(slot.word));
    let owned = text.is_string() && unsafe { (*text.as_string_ptr()).refcount } == 1;
    let is_text = !second.is_literal() && text.is_any_string() && !owned;
    let is_empty = if empty.is_string() {
        (unsafe { (*empty.as_string_ptr()).byte_len }) == 0
    } else {
        empty.is_short_string() && empty.short_string_len() == 0
    };
    (is_text && is_empty).then(|| f64::from_bits(second.word))
}

/// Write the operands behind the text of the first one. `None`: it has another
/// owner or no room, or an operand is not text.
///
/// An operand can be the first one again: its text is in front of the bytes
/// that are written, and its header changes last.
#[inline(always)]
fn append_in_place(slots: &[ConcatPartSlot]) -> Option<f64> {
    let dest = JSValue::from_bits(slots[0].word).as_string_ptr() as *mut StringHeader;
    // SAFETY: `dest` is a valid heap string.
    let joined = unsafe {
        let (text, room) = free_text(dest)?;
        let written = write_operands(&slots[1..], text, room)?;
        grow(dest, slots.len() == 2, &written)
    };
    Some(f64::from_bits(JSValue::string_ptr(joined).bits()))
}

/// The bytes behind the text of `dest`, and how many there are. `None`: `dest`
/// has another owner.
///
/// # Safety
/// `dest` is a valid heap string.
#[inline(always)]
unsafe fn free_text(dest: *mut StringHeader) -> Option<(*mut u8, usize)> {
    if (*dest).refcount != 1 {
        return None;
    }
    let len = (*dest).byte_len as usize;
    let room = (*dest).capacity as usize - len;
    Some((string_data(dest).cast_mut().add(len), room))
}

/// Make the text that is `written` at [`free_text`] part of `dest`.
///
/// # Safety
/// `written` describes the bytes behind the text of `dest`.
#[inline(always)]
unsafe fn grow(dest: *mut StringHeader, one_operand: bool, written: &Written) -> *mut StringHeader {
    let len = (*dest).byte_len as usize;
    let units = (*dest).utf16_len as usize + written.units;
    // Throws while the header still describes the old text.
    super::check_string_length(units);
    (*dest).byte_len = (len + written.len) as u32;
    (*dest).utf16_len = units as u32;
    (*dest).flags = combine_string_flags((*dest).flags, written.flags);
    // Only an operand with a lone surrogate can complete a pair. One operand
    // can do so only where it meets the old text.
    if written.flags & STRING_FLAG_HAS_LONE_SURROGATES == 0 {
        dest
    } else if one_operand {
        canonicalize_concat_boundary(dest, len as u32)
    } else {
        canonicalize_surrogate_pairs(dest)
    }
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

/// The result in a new cell with a reserve. Not a part of the append that
/// grows in place, which would save the registers of both.
#[inline(never)]
fn append_copying(slots: &[ConcatPartSlot]) -> f64 {
    let in_open_block = || {
        let capacity = with_reserve(total_room(slots)?);
        let cell = string_storage_alloc_no_collect(capacity as u32)?;
        // SAFETY: the cell has the capacity, and nothing has moved.
        Some(unsafe { write_owned(slots, cell, capacity) })
    };
    in_open_block().unwrap_or_else(|| append_collecting(slots))
}

/// An operand needs the shared ToString, or the open block has no room.
#[cold]
#[inline(never)]
fn append_collecting(slots: &[ConcatPartSlot]) -> f64 {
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
