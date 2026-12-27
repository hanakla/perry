//! Inline small-integer number-to-string (#10762).
//!
//! `String(n)`, `` `${n}` ``, `n.toString()` and `"" + n` on a number all
//! reach `perry-runtime`'s `small_integer_sso_bits` for an integer in
//! `-9999..=99999`: the answer is an SSO immediate, computed with no
//! allocation. What was left was the call itself and the tag ladder in front
//! of it. This emits the same computation at the call site for operands the
//! type analysis says are numbers, and keeps the runtime call on a cold arm
//! for everything else, including a declared-`number` slot that holds
//! something else at run time.
//!
//! The bits are identical to the runtime's, so the two arms are
//! interchangeable: most significant digit in byte 0, a leading `-` below the
//! digits, and the length at `SHORT_STRING_LEN_SHIFT`. `-0` converts to `0`
//! and compares equal to `0.0`, so it prints `"0"` like the runtime.
//!
//! [`emit_short_text_and_number`] joins the same bits with a short literal, for
//! `` `a${n}` `` and `` `${n}b` ``.

use super::FnCtx;
use crate::block::LlBlock;
use crate::nanbox::{double_literal, i64_literal, SHORT_STRING_TAG};
use crate::types::{LlvmType, DOUBLE, I1, I32, I64};

/// Bit offset of an SSO string's length byte. Must match
/// `perry-runtime::value::tags::SHORT_STRING_LEN_SHIFT`.
const SHORT_STRING_LEN_SHIFT: u64 = 40;

/// Emit the SSO bits of `v` inline when it is an integral double in
/// `-9999..=99999`, and `slow(ctx)` otherwise. Returns the merged NaN-boxed
/// string. `slow` runs with the builder positioned in the cold block and must
/// return a DOUBLE.
pub(crate) fn emit_number_to_string_inline(
    ctx: &mut FnCtx<'_>,
    v: &str,
    slow: impl FnOnce(&mut FnCtx<'_>) -> anyhow::Result<String>,
) -> anyhow::Result<String> {
    emit_number_text(ctx, v, DOUBLE, slow)
}

/// The SSO bits of `v` when it is an integral double in `-9999..=99999`, and
/// its own bits otherwise, as an I64. The arms meet in that type because the
/// reader takes the bits apart: a DOUBLE would send them through a
/// floating-point register and back.
pub(crate) fn emit_small_integer_text_or_bits(
    ctx: &mut FnCtx<'_>,
    v: &str,
) -> anyhow::Result<String> {
    emit_number_text(ctx, v, I64, |_| Ok(v.to_string()))
}

/// [`emit_number_to_string_inline`] whose arms merge as `ty`, DOUBLE or I64.
fn emit_number_text(
    ctx: &mut FnCtx<'_>,
    v: &str,
    ty: LlvmType,
    slow: impl FnOnce(&mut FnCtx<'_>) -> anyhow::Result<String>,
) -> anyhow::Result<String> {
    let merged = |blk: &mut LlBlock, value: String| {
        if ty == I64 {
            blk.bitcast_double_to_i64(&value)
        } else {
            value
        }
    };
    let int_idx = ctx.new_block("num2str.int");
    let fast_idx = ctx.new_block("num2str.fast");
    let slow_idx = ctx.new_cold_block("num2str.slow");
    let merge_idx = ctx.new_block("num2str.merge");
    let fast_label = ctx.block_label(fast_idx);
    let slow_label = ctx.block_label(slow_idx);
    let merge_label = ctx.block_label(merge_idx);

    // One digit first (`expr/short_string.rs`): an integral `0..=9` is the
    // digit's byte in a constant. Everything else continues below.
    let digit = if super::short_string::enabled() {
        let range_idx = ctx.new_block("num2str.range");
        let range_label = ctx.block_label(range_idx);
        let (digit, digit_idx) = super::short_string::emit_digit_arm(ctx, v, &range_label);
        let digit = merged(ctx.block(), digit);
        ctx.block().br(&merge_label);
        ctx.current_block = range_idx;
        Some((digit, digit_idx))
    } else {
        None
    };

    let int = emit_integer_test(
        ctx,
        v,
        (-9_999.0, 99_999.0),
        int_idx,
        &fast_label,
        &slow_label,
    );

    ctx.current_block = fast_idx;
    let fast = {
        let blk = ctx.block();
        let bits = emit_integer_text(blk, &int);
        let boxed = blk.bitcast_i64_to_double(&bits);
        let boxed = merged(blk, boxed);
        blk.br(&merge_label);
        boxed
    };

    ctx.current_block = slow_idx;
    let slow_val = slow(ctx)?;
    let slow_val = merged(ctx.block(), slow_val);
    let slow_end = ctx.block().label.clone();
    ctx.block().br(&merge_label);

    ctx.current_block = merge_idx;
    let fast_label_end = ctx.block_label(fast_idx);
    let digit = digit.map(|(value, idx)| (value, ctx.block_label(idx)));
    let mut incoming = vec![
        (fast.as_str(), fast_label_end.as_str()),
        (slow_val.as_str(), slow_end.as_str()),
    ];
    if let Some((value, label)) = &digit {
        incoming.push((value.as_str(), label.as_str()));
    }
    Ok(ctx.block().phi(ty, &incoming))
}

/// Branch to `yes` when `v` is an integral double inside `range`, to `no`
/// otherwise, and return it as an i32 that is valid in `yes`. `int_idx` is the
/// block between the two tests.
fn emit_integer_test(
    ctx: &mut FnCtx<'_>,
    v: &str,
    range: (f64, f64),
    int_idx: usize,
    yes: &str,
    no: &str,
) -> String {
    // Range first: `fptosi` of an out-of-range value is poison, so it runs
    // only behind this branch. Every comparison with a NaN — a NaN-boxed
    // non-number included — is false.
    let int_label = ctx.block_label(int_idx);
    let blk = ctx.block();
    let lo = blk.fcmp("oge", v, &double_literal(range.0));
    let hi = blk.fcmp("ole", v, &double_literal(range.1));
    let in_range = blk.and(I1, &lo, &hi);
    blk.cond_br(&in_range, &int_label, no);

    ctx.current_block = int_idx;
    let blk = ctx.block();
    let int = blk.fptosi(DOUBLE, v, I32);
    let back = blk.sitofp(I32, &int, DOUBLE);
    let integral = blk.fcmp("oeq", &back, v);
    blk.cond_br(&integral, yes, no);
    int
}

/// The SSO bits of the i32 `int`, which is in `-9999..=99999`.
fn emit_integer_text(blk: &mut LlBlock, int: &str) -> String {
    let neg = blk.icmp_slt(I32, int, "0");
    let negated = blk.sub(I32, "0", int);
    let abs32 = blk.select(I1, &neg, I32, &negated, int);
    let abs = blk.zext(I32, &abs32, I64);
    // Five digits, most significant first, by fixed-point division:
    // `abs * ceil(2^32 / 10^4)` puts `abs / 10^4` in the high word and
    // the scaled remainder in the low word, and each `* 10` of the low
    // word shifts the next digit up. Exact for every `abs < 100000`
    // (checked exhaustively), one multiply per digit where the plain
    // `/ 10`, `% 10` pairs cost about five instructions each. Leading
    // zeros are digits too, so they are shifted out below.
    let low_mask = i64_literal(0xFFFF_FFFF);
    let mut scaled = blk.mul(I64, &abs, "429497");
    let mut packed = blk.lshr(I64, &scaled, "32");
    for byte in 1..5u32 {
        let low = blk.and(I64, &scaled, &low_mask);
        scaled = blk.mul(I64, &low, "10");
        let digit = blk.lshr(I64, &scaled, "32");
        let shifted = blk.shl(I64, &digit, &(byte * 8).to_string());
        packed = blk.or(I64, &packed, &shifted);
    }
    let ascii = blk.or(I64, &packed, &i64_literal(0x30_3030_3030));
    let mut ndig = "1".to_string();
    for bound in ["10", "100", "1000", "10000"] {
        let ge = blk.icmp_uge(I64, &abs, bound);
        let one = blk.zext(I1, &ge, I64);
        ndig = blk.add(I64, &ndig, &one);
    }
    let zeros = blk.sub(I64, "5", &ndig);
    let shift = blk.shl(I64, &zeros, "3");
    let payload = blk.lshr(I64, &ascii, &shift);
    let with_sign = blk.shl(I64, &payload, "8");
    let with_sign = blk.or(I64, &with_sign, &(b'-' as u64).to_string());
    let signed_len = blk.add(I64, &ndig, "1");
    let payload = blk.select(I1, &neg, I64, &with_sign, &payload);
    let len = blk.select(I1, &neg, I64, &signed_len, &ndig);
    let len = blk.shl(I64, &len, &SHORT_STRING_LEN_SHIFT.to_string());
    let bits = blk.or(I64, &payload, &len);
    blk.or(I64, &bits, &i64_literal(SHORT_STRING_TAG))
}

/// `text + String(v)`, or `String(v) + text` when `text_first` is false, for an
/// ASCII `text` of at most four bytes. The result is built inline when `v` is an
/// integer whose text leaves the whole within an SSO string; `call` builds every
/// other one, a large number or a value that is not a number included.
///
/// Neither arm is marked cold: a large number is as ordinary as a small one.
pub(crate) fn emit_short_text_and_number(
    ctx: &mut FnCtx<'_>,
    text: &str,
    text_first: bool,
    v: &str,
    call: impl FnOnce(&mut FnCtx<'_>) -> String,
) -> String {
    debug_assert!(text.is_ascii() && text.len() <= 4);
    let room = 5 - text.len() as u32;
    // `-` takes one of the bytes.
    let range = (
        f64::from(1 - 10i32.pow(room - 1)),
        f64::from(10i32.pow(room) - 1),
    );

    let int_idx = ctx.new_block("cat.int.test");
    let small_idx = ctx.new_block("cat.int.small");
    let digit_idx = ctx.new_block("cat.int.digit");
    let call_idx = ctx.new_block("cat.int.call");
    let merge_idx = ctx.new_block("cat.int.merge");
    let small_label = ctx.block_label(small_idx);
    let digit_label = ctx.block_label(digit_idx);
    let call_label = ctx.block_label(call_idx);
    let merge_label = ctx.block_label(merge_idx);
    let int = emit_integer_test(ctx, v, range, int_idx, &small_label, &call_label);

    // One digit is its byte in a constant.
    ctx.current_block = small_idx;
    let mut incoming = Vec::with_capacity(3);
    if room > 1 {
        let digits_idx = ctx.new_block("cat.int.digits");
        let digits_label = ctx.block_label(digits_idx);
        let blk = ctx.block();
        let one_digit = blk.icmp_ult(I32, &int, "10");
        blk.cond_br(&one_digit, &digit_label, &digits_label);

        ctx.current_block = digits_idx;
        let blk = ctx.block();
        let number = emit_integer_text(blk, &int);
        incoming.push((emit_join(blk, &number, text, text_first), digits_label));
        blk.br(&merge_label);
    } else {
        ctx.block().br(&digit_label);
    }

    ctx.current_block = digit_idx;
    let blk = ctx.block();
    let digit = blk.zext(I32, &int, I64);
    let one_digit = SHORT_STRING_TAG | (1 << SHORT_STRING_LEN_SHIFT) | u64::from(b'0');
    let number = blk.or(I64, &digit, &i64_literal(one_digit));
    incoming.push((emit_join(blk, &number, text, text_first), digit_label));
    blk.br(&merge_label);

    ctx.current_block = call_idx;
    let called = call(ctx);
    incoming.push((called, ctx.block().label.clone()));
    ctx.block().br(&merge_label);

    ctx.current_block = merge_idx;
    let incoming: Vec<_> = incoming
        .iter()
        .map(|(value, label)| (value.as_str(), label.as_str()))
        .collect();
    ctx.block().phi(DOUBLE, &incoming)
}

/// The SSO bits `number` joined with `text`; the two have at most five bytes
/// together, so neither the length nor a shifted byte leaves its field.
fn emit_join(blk: &mut LlBlock, number: &str, text: &str, text_first: bool) -> String {
    let word = text
        .bytes()
        .rev()
        .fold(0u64, |word, byte| (word << 8) | u64::from(byte));
    let text_len = (text.len() as u64) << SHORT_STRING_LEN_SHIFT;
    let bits = if text_first {
        let payload_mask = (1u64 << SHORT_STRING_LEN_SHIFT) - 1;
        let payload = blk.and(I64, number, &i64_literal(payload_mask));
        let head = blk.sub(I64, number, &payload);
        let head = blk.or(I64, &head, &i64_literal(word));
        let head = blk.add(I64, &head, &i64_literal(text_len));
        let moved = blk.shl(I64, &payload, &(8 * text.len()).to_string());
        blk.or(I64, &head, &moved)
    } else {
        let len = blk.lshr(I64, number, &SHORT_STRING_LEN_SHIFT.to_string());
        let len = blk.and(I64, &len, "255");
        let shift = blk.shl(I64, &len, "3");
        let moved = blk.shl(I64, &i64_literal(word), &shift);
        let head = blk.add(I64, number, &i64_literal(text_len));
        blk.or(I64, &head, &moved)
    };
    blk.bitcast_i64_to_double(&bits)
}
