//! Concatenation of two values, and the text of a number.

use super::concat_parts::{MAX_PARTS, concat_pair, concat_values};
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

/// N-way concat for `s = s + a + b + ...`, where `parts[0]` is an owner read
/// of `s`. An all-heap-string chain can copy the suffix pieces straight into a
/// unique accumulator, or allocate the complete result once when it cannot.
/// Other value shapes retain the ordinary concat-chain semantics.
#[unsafe(no_mangle)]
pub extern "C" fn js_string_append_chain(parts: *const f64, n: i32) -> *mut StringHeader {
    let n = (n as usize).min(MAX_PARTS);
    if n < 2 || parts.is_null() {
        return concat_to_heap(parts, n);
    }
    if n <= 4 {
        append_chain_all_heap_strings::<4>(parts, n)
    } else if n <= 8 {
        append_chain_all_heap_strings::<8>(parts, n)
    } else {
        append_chain_all_heap_strings::<MAX_PARTS>(parts, n)
    }
}

/// All-heap-string fast path for [`js_string_append_chain`]. Falling back to
/// [`concat_values`] preserves dynamic/SSO coercion and the `s + s`
/// overlap case without adding those branches to the hot copy loop.
fn append_chain_all_heap_strings<const MAX_PARTS: usize>(
    parts: *const f64,
    n: usize,
) -> *mut StringHeader {
    let mut piece_ptrs: [*const StringHeader; MAX_PARTS] = [std::ptr::null(); MAX_PARTS];
    let mut piece_lens: [u32; MAX_PARTS] = [0; MAX_PARTS];
    let mut total_blen = 0u32;
    let mut total_u16 = 0u32;
    let mut piece_flags = STRING_FLAG_WTF8_VALIDATED;

    for i in 0..n {
        let bits = unsafe { *parts.add(i) }.to_bits();
        if !crate::value::is_heap_string_bits(bits) {
            return concat_to_heap(parts, n);
        }
        let piece = (bits & 0x0000_FFFF_FFFF_FFFF) as *const StringHeader;
        if !is_valid_string_ptr(piece) || (i > 0 && piece == piece_ptrs[0]) {
            return concat_to_heap(parts, n);
        }
        let blen = unsafe { (*piece).byte_len };
        piece_ptrs[i] = piece;
        piece_lens[i] = blen;
        total_blen = total_blen.saturating_add(blen);
        total_u16 = total_u16.saturating_add(unsafe { (*piece).utf16_len });
        piece_flags = combine_string_flags(piece_flags, unsafe { (*piece).flags });
    }

    // The in-place arm below writes the header directly (no
    // `init_string_header`); the saturating sums keep an over-long total
    // over the limit.
    super::check_string_length(total_u16 as usize);
    let dest = piece_ptrs[0] as *mut StringHeader;
    let dest_blen = piece_lens[0];
    let suffix_blen = total_blen.saturating_sub(dest_blen);
    if suffix_blen == 0 {
        return dest;
    }

    unsafe {
        if (*dest).refcount == 1 && total_blen <= (*dest).capacity {
            let mut cursor = (string_data(dest) as *mut u8).add(dest_blen as usize);
            for i in 1..n {
                let len = piece_lens[i] as usize;
                ptr::copy_nonoverlapping(string_data(piece_ptrs[i]), cursor, len);
                cursor = cursor.add(len);
            }
            (*dest).byte_len = total_blen;
            (*dest).utf16_len = total_u16;
            // The new payload is proven only when every piece was proven.
            (*dest).flags = piece_flags;
            return if piece_flags & STRING_FLAG_HAS_LONE_SURROGATES != 0 {
                canonicalize_surrogate_pairs(dest)
            } else {
                dest
            };
        }
    }

    // An empty one-frame accumulator keeps exact capacity: no RSS-for-speed
    // reserve. Once a non-empty accumulator grows, match js_string_append's
    // existing geometric capacity so later iterations remain amortized.
    let capacity = if dest_blen == 0 {
        total_blen
    } else {
        total_blen.saturating_mul(2).max(32)
    };

    if let Some((result, cursor)) = string_storage_alloc_no_collect(capacity) {
        return unsafe {
            init_string_header(result, total_u16, total_blen, capacity, 1, piece_flags);
            copy_heap_chain(&piece_ptrs, &piece_lens, n, cursor);
            if piece_flags & STRING_FLAG_HAS_LONE_SURROGATES != 0 {
                canonicalize_surrogate_pairs(result)
            } else {
                result
            }
        };
    }

    let scope = crate::gc::RuntimeHandleScope::new();
    let mut handles = [None; MAX_PARTS];
    for i in 0..n {
        handles[i] = Some(scope.root_string_ptr(piece_ptrs[i]));
    }
    let (result, mut cursor) = string_storage_alloc(capacity);
    unsafe {
        init_string_header(result, total_u16, total_blen, capacity, 1, piece_flags);
        for i in 0..n {
            let len = piece_lens[i] as usize;
            if len == 0 {
                continue;
            }
            handles[i]
                .expect("append-chain string handle")
                .with_const_ptr::<StringHeader, _>(|piece| {
                    ptr::copy_nonoverlapping(string_data(piece), cursor, len);
                });
            cursor = cursor.add(len);
        }
        if piece_flags & STRING_FLAG_HAS_LONE_SURROGATES != 0 {
            canonicalize_surrogate_pairs(result)
        } else {
            result
        }
    }
}

/// The concatenation of `parts[..n]` as a heap string.
fn concat_to_heap(parts: *const f64, n: usize) -> *mut StringHeader {
    let values = if parts.is_null() {
        &[]
    } else {
        unsafe { std::slice::from_raw_parts(parts, n) }
    };
    crate::value::js_jsvalue_to_string(concat_values(values))
}

unsafe fn copy_heap_chain<const MAX_PARTS: usize>(
    piece_ptrs: &[*const StringHeader; MAX_PARTS],
    piece_lens: &[u32; MAX_PARTS],
    n: usize,
    mut cursor: *mut u8,
) {
    for i in 0..n {
        let len = piece_lens[i] as usize;
        if len == 0 {
            continue;
        }
        unsafe {
            ptr::copy_nonoverlapping(string_data(piece_ptrs[i]), cursor, len);
            cursor = cursor.add(len);
        }
    }
}

/// Format an f64 into a 32-byte stack buffer using the fast paths from
/// `js_string_concat_value` / `js_value_concat_string`. Returns the number
/// of bytes written.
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
