//! Concatenation of two values, and the text of a number.

use super::concat_parts::concat_pair;
use super::*;
use crate::value::JSValue;

/// Canonicalize a freshly-built concatenation result for WTF-8: a lone high
/// surrogate immediately followed by a lone low surrogate (which can newly
/// arise when two surrogate-bearing strings are joined, e.g.
/// `String.fromCharCode(0xD83D) + String.fromCharCode(0xDE00)` or
/// `"\uD83D" + "\uDE00"`) must be stored as the astral code point's 4-byte
/// UTF-8, so `codePointAt` / console output match JS. Each surrogate is a
/// 3-byte WTF-8 sequence: high = `ED A0..AF 80..BF`, low = `ED B0..BF 80..BF`.
///
/// Cheap-gated by the caller on `STRING_FLAG_HAS_LONE_SURROGATES`: ordinary
/// (ASCII / valid-UTF-8) concatenations never reach here. When no adjacent
/// pair exists (a genuinely lone surrogate), the input pointer is returned
/// unchanged; only an actual merge allocates a new string. `utf16_len` is
/// unaffected (a pair and its astral form are both 2 code units). (#4793)
pub(crate) fn canonicalize_surrogate_pairs(ptr: *mut StringHeader) -> *mut StringHeader {
    if !is_valid_string_ptr(ptr) {
        return ptr;
    }
    let (blen, u16len, flags) = unsafe { ((*ptr).byte_len, (*ptr).utf16_len, (*ptr).flags) };
    if flags & STRING_FLAG_HAS_LONE_SURROGATES == 0 || blen < 6 {
        return ptr;
    }
    let bytes = unsafe { std::slice::from_raw_parts(string_data(ptr), blen as usize) };

    // First pass: is there any adjacent high→low surrogate pair? Avoid all
    // allocation for the common single-lone-surrogate result.
    let is_high = |s: &[u8]| s[0] == 0xED && (0xA0..=0xAF).contains(&s[1]);
    let is_low = |s: &[u8]| s[0] == 0xED && (0xB0..=0xBF).contains(&s[1]);
    let mut has_pair = false;
    let mut i = 0usize;
    while i + 6 <= bytes.len() {
        if is_high(&bytes[i..]) && is_low(&bytes[i + 3..]) {
            has_pair = true;
            break;
        }
        i += 1;
    }
    if !has_pair {
        return ptr;
    }

    // Second pass: rebuild, merging each high→low pair into 4-byte UTF-8 and
    // tracking whether any surrogate remains lone (to keep the flag accurate).
    let mut out: Vec<u8> = Vec::with_capacity(blen as usize);
    let mut still_has_lone = false;
    let mut i = 0usize;
    while i < bytes.len() {
        let rem = &bytes[i..];
        if rem.len() >= 3 && rem[0] == 0xED && (0xA0..=0xBF).contains(&rem[1]) {
            // A surrogate sequence. Try to pair a high with a following low.
            if is_high(rem) && rem.len() >= 6 && is_low(&rem[3..]) {
                let hi = ((rem[0] as u32 & 0x0F) << 12)
                    | ((rem[1] as u32 & 0x3F) << 6)
                    | (rem[2] as u32 & 0x3F);
                let lo = ((rem[3] as u32 & 0x0F) << 12)
                    | ((rem[4] as u32 & 0x3F) << 6)
                    | (rem[5] as u32 & 0x3F);
                let astral = 0x10000 + ((hi - 0xD800) << 10) + (lo - 0xDC00);
                let ch = unsafe { char::from_u32_unchecked(astral) };
                let mut buf = [0u8; 4];
                out.extend_from_slice(ch.encode_utf8(&mut buf).as_bytes());
                i += 6;
                continue;
            }
            // Lone surrogate — copy verbatim, remember the flag stays set.
            still_has_lone = true;
            out.extend_from_slice(&rem[..3]);
            i += 3;
            continue;
        }
        out.push(bytes[i]);
        i += 1;
    }

    let new_flags = (flags & STRING_FLAG_WTF8_VALIDATED)
        | if still_has_lone {
            STRING_FLAG_HAS_LONE_SURROGATES
        } else {
            0
        };
    js_string_from_bytes_known_utf16(out.as_ptr(), out.len() as u32, u16len, new_flags)
}

/// `ptr::copy_nonoverlapping` with a byte loop for short payloads: the libc
/// `memmove`/`memcpy` PLT call costs more than the copy itself for the
/// digit-and-slug-sized strings the concat hot paths assemble (a 3-byte
/// prefix + 3 digits was paying two `_platform_memmove` calls per op, ~24%
/// of the `"id-" + i` loop in `sample`). 16 is past every SSO/digit shape
/// while keeping the loop trivially unrollable.
///
/// # Safety
/// Same contract as `ptr::copy_nonoverlapping`: both regions valid for
/// `len` bytes, non-overlapping.
#[inline(always)]
pub(crate) unsafe fn copy_bytes_small(src: *const u8, dst: *mut u8, len: usize) {
    // Overlapping-window chunk copies, NOT a byte loop: LLVM's loop-idiom
    // pass recognises a plain byte loop and emits the very `memcpy` call
    // this helper exists to avoid (verified in `sample`: the loop version
    // still showed `_platform_memmove`). Each arm reads/writes two windows
    // that both lie inside `[0, len)`, so nothing outside the regions is
    // touched even when the windows overlap each other.
    if len >= 16 {
        ptr::copy_nonoverlapping(src, dst, len);
    } else if len >= 8 {
        let head = src.cast::<u64>().read_unaligned();
        let tail = src.add(len - 8).cast::<u64>().read_unaligned();
        dst.cast::<u64>().write_unaligned(head);
        dst.add(len - 8).cast::<u64>().write_unaligned(tail);
    } else if len >= 4 {
        let head = src.cast::<u32>().read_unaligned();
        let tail = src.add(len - 4).cast::<u32>().read_unaligned();
        // GC_STORE_AUDIT(POINTER_FREE): all unaligned arms copy raw UTF-8
        // payload bytes, never traced slots.
        dst.cast::<u32>().write_unaligned(head);
        dst.add(len - 4).cast::<u32>().write_unaligned(tail);
    } else if len >= 2 {
        let head = src.cast::<u16>().read_unaligned();
        let tail = src.add(len - 2).cast::<u16>().read_unaligned();
        dst.cast::<u16>().write_unaligned(head);
        dst.add(len - 2).cast::<u16>().write_unaligned(tail);
    } else if len == 1 {
        // GC_STORE_AUDIT(POINTER_FREE): string payload BYTES, not JSValues —
        // this helper copies UTF-8 into freshly allocated storage, so no slot
        // here can hold a heap edge and no barrier applies. The wider arms
        // above do the same copy through `write_unaligned`.
        *dst = *src;
    }
}

crate::cteval!(pure);
/// `l + r` where at least one operand is a string and codegen has no proof of
/// which. A wrong annotation, an object and a Symbol take the full `+`.
#[unsafe(no_mangle)]
pub extern "C" fn js_string_concat_box(l_value: f64, r_value: f64) -> f64 {
    // Two short ASCII strings whose join fits inline are built from the bits
    // (see `short_pair`).
    if super::short_pair::short_pairs_enabled() {
        if let Some(joined) = super::short_pair::concat_short_pair(l_value, r_value) {
            return joined;
        }
    }
    if let Some(joined) = super::growing::switched_append(l_value, r_value) {
        return joined;
    }
    concat_box_general(l_value, r_value)
}

/// Not a part of [`js_string_concat_box`]: a short pair would pay for its frame.
#[inline(never)]
fn concat_box_general(l_value: f64, r_value: f64) -> f64 {
    let [l, r] = [l_value, r_value].map(|value| JSValue::from_bits(value.to_bits()));
    if (l.is_any_string() || r.is_any_string()) && !l.is_reference() && !r.is_reference() {
        return concat_pair(l_value, r_value);
    }
    // SAFETY: any two values.
    unsafe { crate::value::js_dynamic_string_or_number_add(l_value, r_value) }
}

/// `a + b` for runtime code that holds the headers. An invalid header is an
/// empty string.
#[unsafe(no_mangle)]
pub extern "C" fn js_string_concat(
    a: *const StringHeader,
    b: *const StringHeader,
) -> *mut StringHeader {
    if crate::hot_diag::enum_on() {
        crate::hot_diag::enum_with(|d| d.concat_calls += 1);
    }
    let [a, b] = [a, b].map(|header| {
        f64::from_bits(if is_valid_string_ptr(header) {
            JSValue::string_ptr(header.cast_mut()).bits()
        } else {
            JSValue::short_string_unchecked(b"").bits()
        })
    });
    js_string_materialize_to_heap(concat_pair(a, b))
}

/// Format an f64 into a 32-byte stack buffer. Returns the number of bytes
/// written.
///
/// A call of its own: inside `write_operands`, its constants would be set up
/// for operands without a number too.
#[inline(never)]
pub(crate) fn format_number_into(value: f64, buf: &mut [u8; 32]) -> usize {
    // Integers that fit i32 are the bulk of every formatted number — loop
    // counters, ids, counts, sizes, byte values, HTTP codes — and this arm
    // decides them without the i64 arm's range test and without its
    // `is_nan`/`is_infinite` pair.
    //
    // Both halves of the guard are load-bearing, and the range test is
    // load-bearing for SPEED as well as correctness: `abs() < 2^31` is what
    // lets LLVM prove the `as i32` cannot overflow and emit a bare
    // `cvttsd2si` instead of Rust's ~8-instruction SATURATING cast sequence.
    // Written without it (guarding on the `(n as f64) == value` round trip
    // alone) this arm MEASURED 7 instructions per call SLOWER than the code
    // it replaced on 6-digit values, for exactly that reason. The i64 arm
    // below gets the same proof from its own `abs() < 1e15`.
    //
    // The range test excludes NaN and +-Infinity (every comparison with NaN is
    // false), and the round trip then excludes a fraction. It replaced
    // `fract() == 0.0`, which on the baseline x86-64 target is a libm `trunc`
    // call — 15 instructions on every integer formatted (#10762). `-0.0`
    // passes, converts to 0 and renders "0" — the spec answer, and the same
    // one the `value == 0.0` arm below produces.
    //
    // Strictly additive: every value this accepts is exactly an i32, which the
    // i64 arm would have handed to these very same `fast_itoa_u32` /
    // `fast_itoa_i64` helpers. The bytes cannot differ.
    if value.abs() < 2_147_483_648.0 {
        let n = value as i32;
        if n as f64 == value {
            if n >= 0 {
                return fast_itoa_u32(n as u32, buf);
            }
            return fast_itoa_i64(n as i64, buf);
        }
    }
    if value.fract() == 0.0 && value.abs() < 1e15 && !value.is_nan() && !value.is_infinite() {
        let n = value as i64;
        if (0..=999_999_999).contains(&n) {
            return fast_itoa_u32(n as u32, buf);
        }
        return fast_itoa_i64(n, buf);
    }
    if value.is_nan() {
        buf[..3].copy_from_slice(b"NaN");
        return 3;
    }
    if value.is_infinite() {
        if value > 0.0 {
            buf[..8].copy_from_slice(b"Infinity");
            return 8;
        }
        buf[..9].copy_from_slice(b"-Infinity");
        return 9;
    }
    if value == 0.0 {
        buf[0] = b'0';
        return 1;
    }
    // #3987: match ECMAScript NumberToString (scientific notation for
    // |n| >= 1e21 / < 1e-6) instead of Rust's full-decimal `{}`.
    format_ryu_js_into(value, buf)
}

/// Signed decimal into a stack buffer; the concat paths' replacement for
/// `format!("{}", n)`, which allocated and freed a heap `String` per piece.
/// Every caller passes a value with `|n| < 1e15`, so 32 bytes always fit.
#[inline]
pub(crate) fn fast_itoa_i64(n: i64, buf: &mut [u8; 32]) -> usize {
    if (0..=u32::MAX as i64).contains(&n) {
        return fast_itoa_u32(n as u32, buf);
    }
    let negative = n < 0;
    let mut v = n.unsigned_abs();
    let digits = v.ilog10() as usize + 1;
    let len = digits + usize::from(negative);
    if negative {
        buf[0] = b'-';
    }
    let mut pos = len;
    while v > 0 {
        pos -= 1;
        buf[pos] = b'0' + (v % 10) as u8;
        v /= 10;
    }
    len
}

/// ECMAScript `Number::toString` for a finite value outside the integer fast
/// path, written straight into a stack buffer. `ryu-js` supplies the even
/// tie-break and the fixed/scientific thresholds (#3987), exactly as
/// `js_format_f64` does, without the intermediate heap `String`. Its longest
/// output (sign, 17 digits, point, exponent) is 25 bytes.
///
/// A call of its own: an integer does not pay for the stack of this buffer.
#[inline(never)]
fn format_ryu_js_into(value: f64, buf: &mut [u8; 32]) -> usize {
    let mut ryu = ryu_js::Buffer::new();
    let bytes = ryu.format_finite(value).as_bytes();
    let len = bytes.len().min(buf.len());
    buf[..len].copy_from_slice(&bytes[..len]);
    len
}

/// Two decimal digits per entry, `"00".."99"`. A constant of the formatter,
/// not a cache.
const DIGIT_PAIRS: &[u8; 200] = b"0001020304050607080910111213141516171819\
2021222324252627282930313233343536373839\
4041424344454647484950515253545556575859\
6061626364656667686970717273747576777879\
8081828384858687888990919293949596979899";

/// Decimal digit count of `n` (`0` has one).
#[inline(always)]
pub(crate) fn decimal_len(n: u32) -> usize {
    (n | 1).ilog10() as usize + 1
}

/// Write the `len` decimal digits of `n` at `out..out+len`, two per step,
/// back to front. `len` must be `decimal_len(n)`.
///
/// # Safety
/// `out` is valid for `len` bytes.
#[inline(always)]
pub(crate) unsafe fn write_decimal(out: *mut u8, mut n: u32, len: usize) {
    let mut pos = len;
    while n >= 100 {
        let pair = (n % 100) as usize * 2;
        n /= 100;
        pos -= 2;
        out.add(pos)
            .copy_from_nonoverlapping(DIGIT_PAIRS.as_ptr().add(pair), 2);
    }
    if n >= 10 {
        pos -= 2;
        let pair = n as usize * 2;
        out.add(pos)
            .copy_from_nonoverlapping(DIGIT_PAIRS.as_ptr().add(pair), 2);
    } else {
        pos -= 1;
        *out.add(pos) = b'0' + n as u8;
    }
    debug_assert_eq!(pos, 0);
}

/// Fast integer-to-ASCII formatting into a provided buffer.
/// Returns the number of bytes written.
///
/// The length is known first (one `ilog10`), then digits are written in place
/// back-to-front two at a time: one divide by 100 per pair halves the serial
/// multiply-high chain a digit-at-a-time loop pays (6-7 digit ids are the
/// common shape).
#[inline]
pub(crate) fn fast_itoa_u32(n: u32, buf: &mut [u8; 32]) -> usize {
    let len = decimal_len(n);
    // SAFETY: `len <= 10 <= buf.len()`.
    unsafe { write_decimal(buf.as_mut_ptr(), n, len) };
    len
}

#[cfg(test)]
#[path = "concat_primitive_tests.rs"]
mod primitive_tests;
