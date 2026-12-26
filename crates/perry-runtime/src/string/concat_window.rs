//! One-pass concatenation into the open nursery block.
//!
//! The result of a short concatenation is written where the next allocation
//! will land: each operand is classified and copied in one step at a cursor in
//! the block's free tail, and the allocation then claims exactly the bytes that
//! were written. Nothing is published before that claim, so an operand this
//! pass does not take abandons the text and the caller starts over on its
//! general path. No step can collect or run user code, so borrowed heap
//! payloads stay where they are.

use super::concat::format_number_into;
use super::concat_parts::{lit_blen, lit_units, ConcatPartSlot, CONCAT_PART_VALUE};
use super::*;
use crate::value::{
    JSValue, POINTER_MASK, SHORT_STRING_LEN_SHIFT, SHORT_STRING_MAX_LEN, SHORT_STRING_TAG,
    STRING_TAG, TAG_FALSE, TAG_NULL, TAG_TRUE, TAG_UNDEFINED,
};

/// The longest text built here. Past it the copies dominate, and a pass that
/// is abandoned late would waste them.
const MAX_TEXT: usize = 512;

/// Room kept free past the cursor: a word-sized operand stores eight bytes and
/// a formatted number may use a 32-byte buffer, whatever their text lengths.
const SLACK: usize = 32;

const STRING_HEADER_SIZE: usize = std::mem::size_of::<StringHeader>();

const SHORT_PAYLOAD: u64 = (1 << (SHORT_STRING_MAX_LEN * 8)) - 1;
const HIGH_BITS: u64 = 0x8080_8080_8080_8080;

/// The decimal text of `n < 10^8` as bytes in memory order, and its length.
#[inline(always)]
pub(super) fn decimal_word(n: u32) -> (u64, usize) {
    debug_assert!(n < 100_000_000);
    // Split into 4-, 2- and 1-digit lanes, most significant in the low lane.
    // The reciprocals are exact for their lane ranges, `0..10^4` and `0..100`.
    let fours = u64::from(n / 10_000) | (u64::from(n % 10_000) << 32);
    let hundreds = ((fours * 10_486) >> 20) & 0x0000_007F_0000_007F;
    let twos = hundreds | ((fours - hundreds * 100) << 16);
    let tens = ((twos * 103) >> 10) & 0x000F_000F_000F_000F;
    let digits = tens | ((twos - tens * 10) << 8);
    // The marker in the last byte makes `0` one digit.
    let leading = (digits | (1 << 56)).trailing_zeros() & !7;
    let text = (digits | 0x3030_3030_3030_3030) >> leading;
    (text, 8 - (leading / 8) as usize)
}

/// The text of an integer that fits eight bytes: `-10^7 < value < 10^8`, `-0`
/// included. A NaN-boxed value of any other kind is a NaN and fails the range
/// tests.
#[inline(always)]
fn small_integer_text(value: f64) -> Option<(u64, usize)> {
    if (0.0..100_000_000.0).contains(&value) {
        // SAFETY: the range test keeps the value inside `i32`.
        let int = unsafe { value.to_int_unchecked::<i32>() };
        return (f64::from(int) == value).then(|| decimal_word(int as u32));
    }
    if value > -10_000_000.0 && value < 0.0 {
        // SAFETY: as above.
        let int = unsafe { value.to_int_unchecked::<i32>() };
        return (f64::from(int) == value).then(|| {
            let (digits, len) = decimal_word(int.unsigned_abs());
            (digits << 8 | u64::from(b'-'), len + 1)
        });
    }
    None
}

/// The text of an inline ASCII string.
#[inline(always)]
fn inline_ascii_text(bits: u64) -> Option<(u64, usize)> {
    let payload = bits & SHORT_PAYLOAD;
    (JSValue::from_bits(bits).is_short_string() && payload & HIGH_BITS == 0)
        .then_some((payload, ((bits >> SHORT_STRING_LEN_SHIFT) & 0xFF) as usize))
}

/// An operand of the register entries as at most eight ASCII bytes and their
/// count: a literal as codegen passes it, a small integer or an inline string.
#[inline(always)]
pub(super) fn short_text(word: u64, meta: u64) -> Option<(u64, usize)> {
    if meta != CONCAT_PART_VALUE {
        return Some((word, meta as usize));
    }
    small_integer_text(f64::from_bits(word)).or_else(|| inline_ascii_text(word))
}

/// The `len <= 8` bytes at `source` as a little-endian word. The bytes meet in
/// a register: a buffer filled by two short stores and read back as one word
/// would wait for both stores to leave the store buffer.
///
/// # Safety
/// `source` is valid for `len` bytes.
#[inline(always)]
unsafe fn short_word(source: *const u8, len: usize) -> u64 {
    // The two loads of an arm may overlap; the shared bytes are equal.
    if len >= 4 {
        let first = u32::from_le(source.cast::<u32>().read_unaligned());
        let last = u32::from_le(source.add(len - 4).cast::<u32>().read_unaligned());
        u64::from(first) | (u64::from(last) << ((len - 4) * 8))
    } else if len >= 2 {
        let first = u16::from_le(source.cast::<u16>().read_unaligned());
        let last = u16::from_le(source.add(len - 2).cast::<u16>().read_unaligned());
        u64::from(first) | (u64::from(last) << ((len - 2) * 8))
    } else if len == 1 {
        u64::from(source.read())
    } else {
        0
    }
}

/// `"prefix" + value` for an ASCII literal and an integer of at most eight
/// characters, or `None` for another value, a long literal or a full block.
#[inline(always)]
pub(super) fn join_literal_integer(lit: *const u8, meta: u64, value: f64) -> Option<f64> {
    let blen = lit_blen(meta) as usize;
    let digits = small_integer_text(value)?;
    if blen <= 8 {
        // SAFETY: codegen passes the address of `blen` literal bytes.
        return join_short([(unsafe { short_word(lit, blen) }, blen), digits]);
    }
    if blen > MAX_TEXT {
        return None;
    }
    let cell =
        crate::arena::open_young_cell(crate::gc::GC_HEADER_SIZE + STRING_HEADER_SIZE + blen + 16)?;
    let (word, digit_len) = digits;
    let len = blen + digit_len;
    // SAFETY: the digits are at most eight bytes, so the last store ends inside
    // the room asked for, and it covers the cell's alignment tail.
    unsafe {
        let text = cell.payload().add(STRING_HEADER_SIZE);
        short_copy::copy_bytes(lit, text, blen);
        // GC_STORE_AUDIT(POINTER_FREE): text bytes in unclaimed storage.
        text.add(blen).cast::<u64>().write_unaligned(word.to_le());
        // GC_STORE_AUDIT(POINTER_FREE): text bytes in unclaimed storage.
        text.add(len).cast::<u64>().write_unaligned(0);
        Some(claim_string(
            cell,
            len,
            len as u32,
            STRING_FLAG_WTF8_VALIDATED,
        ))
    }
}

/// `"prefix" + value` for an ASCII literal and a number.
#[inline(always)]
pub(super) fn join_literal_number(lit: *const u8, meta: u64, value: f64) -> Option<f64> {
    if let Some(joined) = join_literal_integer(lit, meta, value) {
        return Some(joined);
    }
    let parts = [
        ConcatPartSlot {
            word: lit as u64,
            part_meta: meta,
        },
        ConcatPartSlot {
            word: value.to_bits(),
            part_meta: CONCAT_PART_VALUE,
        },
    ];
    // SAFETY: two initialized slots.
    unsafe { concat_in_window(parts.as_ptr(), 2) }
}

/// The concatenation of [`short_text`] pieces, or `None` when the open block
/// has no room. Every byte of a piece past its count is zero.
#[inline(always)]
pub(super) fn join_short<const N: usize>(pieces: [(u64, usize); N]) -> Option<f64> {
    let len: usize = pieces.iter().map(|(_, blen)| blen).sum();
    if len <= SHORT_STRING_MAX_LEN {
        let mut payload = 0;
        let mut at = 0;
        for (word, blen) in pieces {
            payload |= word << (at * 8);
            at += blen;
        }
        return Some(inline_value(payload, len));
    }
    let cell = crate::arena::open_young_cell(
        crate::gc::GC_HEADER_SIZE + STRING_HEADER_SIZE + (N + 1) * 8,
    )?;
    // SAFETY: a piece is at most eight bytes, so each store ends inside the
    // room asked for, and the zero word covers the cell's alignment tail.
    unsafe {
        let text = cell.payload().add(STRING_HEADER_SIZE);
        let mut at = 0;
        for (word, blen) in pieces {
            // GC_STORE_AUDIT(POINTER_FREE): text bytes in unclaimed storage.
            text.add(at).cast::<u64>().write_unaligned(word.to_le());
            at += blen;
        }
        // GC_STORE_AUDIT(POINTER_FREE): text bytes in unclaimed storage.
        text.add(len).cast::<u64>().write_unaligned(0);
        Some(claim_string(
            cell,
            len,
            len as u32,
            STRING_FLAG_WTF8_VALIDATED,
        ))
    }
}

#[inline(always)]
fn inline_value(payload: u64, len: usize) -> f64 {
    f64::from_bits(SHORT_STRING_TAG | ((len as u64) << SHORT_STRING_LEN_SHIFT) | payload)
}

/// Allocate the string whose text is already in `cell`.
///
/// # Safety
/// As [`OpenYoungCell::claim`](crate::arena::OpenYoungCell::claim).
#[inline(always)]
unsafe fn claim_string(
    cell: crate::arena::OpenYoungCell,
    len: usize,
    units: u32,
    flags: u32,
) -> f64 {
    let header = cell
        .claim(STRING_HEADER_SIZE + len, crate::gc::GC_TYPE_STRING)
        .cast::<StringHeader>();
    init_string_header(header, units, len as u32, len as u32, 0, flags);
    f64::from_bits(STRING_TAG | header as u64)
}

/// The text of `true`, `false`, `null` or `undefined`.
#[inline(always)]
fn primitive_word(bits: u64) -> Option<&'static [u8]> {
    match bits {
        TAG_TRUE => Some(b"true"),
        TAG_FALSE => Some(b"false"),
        TAG_NULL => Some(b"null"),
        TAG_UNDEFINED => Some(b"undefined"),
        _ => None,
    }
}

/// A piece above this length is copied only after [`rest_may_fit`]: an
/// abandoned copy of it would cost more than the look ahead.
const LONG_PIECE: usize = 32;

/// Whether the pass can still end inside `room` more bytes with the operands
/// `from..n`, judged by their kinds and the lengths of strings and literals.
/// A number counts as nothing here; its text is measured when it is written.
///
/// # Safety
/// As [`concat_in_window`].
#[inline(never)]
unsafe fn rest_may_fit(parts: *const ConcatPartSlot, from: usize, n: usize, room: usize) -> bool {
    let mut room = room;
    for i in from..n {
        let ConcatPartSlot { word, part_meta } = *parts.add(i);
        let value = JSValue::from_bits(word);
        let blen = if part_meta != CONCAT_PART_VALUE {
            lit_blen(part_meta) as usize
        } else if word & !POINTER_MASK == STRING_TAG {
            let header = (word & POINTER_MASK) as *const StringHeader;
            if !is_valid_string_ptr(header) {
                return false;
            }
            let blen = (*header).byte_len as usize;
            if blen != 0 && (*header).flags & STRING_FLAG_HAS_LONE_SURROGATES != 0 {
                return false;
            }
            blen
        } else if value.is_number() || inline_ascii_text(word).is_some() {
            0
        } else if let Some(text) = primitive_word(word) {
            text.len()
        } else {
            return false;
        };
        if blen > room {
            return false;
        }
        room -= blen;
    }
    true
}

/// The value of the concatenation, or `None` when an operand is not a literal,
/// a number, a string without lone surrogates or a [`primitive_word`], when the
/// text is long, or when the open block has no room. `None` leaves no trace.
///
/// # Safety
/// `parts` points at `n` operand slots as codegen writes them.
#[inline(always)]
pub(super) unsafe fn concat_in_window(parts: *const ConcatPartSlot, n: usize) -> Option<f64> {
    let cell = crate::arena::open_young_cell(
        crate::gc::GC_HEADER_SIZE + STRING_HEADER_SIZE + MAX_TEXT + SLACK,
    )?;
    let text = cell.payload().add(STRING_HEADER_SIZE);
    let mut len = 0usize;
    let mut units = 0u32;
    let mut flags = STRING_FLAG_WTF8_VALIDATED;
    for i in 0..n {
        let slot = *parts.add(i);
        let out = text.add(len);
        let bits = slot.word;
        if slot.part_meta != CONCAT_PART_VALUE {
            let blen = lit_blen(slot.part_meta) as usize;
            if blen > MAX_TEXT - len
                || (blen > LONG_PIECE && !rest_may_fit(parts, i + 1, n, MAX_TEXT - len - blen))
            {
                return None;
            }
            short_copy::copy_bytes(bits as *const u8, out, blen);
            len += blen;
            units += lit_units(slot.part_meta);
        } else if let Some((word, blen)) = small_integer_text(f64::from_bits(bits)) {
            // GC_STORE_AUDIT(POINTER_FREE): text bytes in unclaimed storage.
            out.cast::<u64>().write_unaligned(word.to_le());
            len += blen;
            units += blen as u32;
            if len > MAX_TEXT {
                return None;
            }
        } else if bits & !POINTER_MASK == STRING_TAG {
            let header = (bits & POINTER_MASK) as *const StringHeader;
            if !is_valid_string_ptr(header) {
                return None;
            }
            let blen = (*header).byte_len as usize;
            // An empty operand contributes neither bytes nor provenance.
            if blen != 0 {
                let part_flags = (*header).flags;
                if blen > MAX_TEXT - len
                    || part_flags & STRING_FLAG_HAS_LONE_SURROGATES != 0
                    || (blen > LONG_PIECE && !rest_may_fit(parts, i + 1, n, MAX_TEXT - len - blen))
                {
                    return None;
                }
                short_copy::copy_bytes(string_data(header), out, blen);
                flags = combine_string_flags(flags, part_flags);
                len += blen;
                units += (*header).utf16_len;
            }
        } else if let Some((word, blen)) = inline_ascii_text(bits) {
            // GC_STORE_AUDIT(POINTER_FREE): text bytes in unclaimed storage.
            out.cast::<u64>().write_unaligned(word.to_le());
            len += blen;
            units += blen as u32;
            if len > MAX_TEXT {
                return None;
            }
        } else if JSValue::from_bits(bits).is_number() {
            let blen = write_other_number(f64::from_bits(bits), out);
            len += blen;
            units += blen as u32;
            if len > MAX_TEXT {
                return None;
            }
        } else if let Some(word) = primitive_word(bits) {
            short_copy::copy_bytes(word.as_ptr(), out, word.len());
            len += word.len();
            units += word.len() as u32;
            if len > MAX_TEXT {
                return None;
            }
        } else {
            return None;
        }
    }
    if len <= SHORT_STRING_MAX_LEN && units as usize == len {
        let payload = u64::from_le(text.cast::<u64>().read_unaligned()) & ((1 << (len * 8)) - 1);
        return Some(inline_value(payload, len));
    }
    // The bytes between the text and the cell's aligned end are part of the
    // cell (`zero_alignment_padding_tail`).
    // GC_STORE_AUDIT(POINTER_FREE): text bytes in unclaimed storage.
    text.add(len).cast::<u64>().write_unaligned(0);
    Some(claim_string(cell, len, units, flags))
}

/// Fractions, integers whose text is longer than eight bytes, `NaN` and the
/// infinities.
///
/// # Safety
/// `out` is valid for 32 bytes.
#[inline(never)]
unsafe fn write_other_number(value: f64, out: *mut u8) -> usize {
    format_number_into(value, &mut *out.cast::<[u8; 32]>())
}
