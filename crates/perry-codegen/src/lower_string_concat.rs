//! String CONCATENATION and self-append lowering.
//!
//! Split out of `lower_string_method.rs` (#7615 slice 8). That file was 1,957
//! lines against `scripts/check_file_size.sh`'s 2,000-line cap, and the Layer 1
//! rooting migration has to add closure scopes to five of the functions here —
//! `with_operands_rooted` and `with_rooted_accumulator` both re-indent the body
//! they own, which is line growth on a file with 43 lines of headroom.
//!
//! Pure move, no behaviour change. The boundary is the one the file already
//! had: everything above it dispatches a `str.<method>(...)` call, everything
//! here lowers `a + b` / `s += x` on strings. `str_operand_handle_tag_dispatched`
//! is `pub(crate)` rather than private because three of the dispatch arms above
//! call it.

pub(crate) mod concat_operand;

use anyhow::{Result, anyhow, bail};
use perry_hir::Expr;
use perry_hir::types::Type as HirType;

use crate::block::LlBlock;
use crate::expr::{
    FnCtx, current_closure_ptr_value, emit_root_nanbox_store_on_block, lower_expr,
    nanbox_string_inline, operand_keeps_string, unbox_str_handle,
};
use crate::types::{DOUBLE, I1, I8, I32, I64};

use crate::rooting::{
    EmittedValue, Repr, RootedGroup, operand_may_collect, with_operands_rooted, with_rooted_group,
};

/// Storage used by a source-level binding that can own an appendable string.
///
/// Heap cells and module roots are variable storage, not aliases of the value
/// they contain. Keeping that distinction here lets them retain the unique
/// string bit until an ordinary `LocalGet` extracts the value (#8432).
enum StringAppendTarget {
    /// A binding in a scope context object (`crate::scope_env`).
    Scoped(u32),
    LocalSlot(String),
    BoxedLocal(String),
    Captured {
        id: u32,
        index: u32,
        boxed: bool,
    },
    ModuleGlobal(String),
}

impl StringAppendTarget {
    fn for_local(ctx: &FnCtx<'_>, local_id: u32) -> Option<Self> {
        if ctx.boxed_vars.contains(&local_id)
            && crate::scope_env::access::slot(ctx, local_id).is_some()
            && (ctx.closure_captures.contains_key(&local_id) || ctx.locals.contains_key(&local_id))
        {
            return Some(Self::Scoped(local_id));
        }
        if let Some(&index) = ctx.closure_captures.get(&local_id) {
            return Some(Self::Captured {
                id: local_id,
                index,
                boxed: ctx.boxed_vars.contains(&local_id),
            });
        }
        if ctx.boxed_vars.contains(&local_id) && !ctx.module_globals.contains_key(&local_id) {
            return ctx.locals.get(&local_id).cloned().map(Self::BoxedLocal);
        }
        if let Some(slot) = ctx.locals.get(&local_id).cloned() {
            return Some(Self::LocalSlot(slot));
        }
        ctx.module_globals
            .get(&local_id)
            .map(|name| Self::ModuleGlobal(format!("@{name}")))
    }

    fn load(&self, ctx: &mut FnCtx<'_>) -> Result<String> {
        match self {
            Self::LocalSlot(slot) | Self::ModuleGlobal(slot) => Ok(ctx.block().load(DOUBLE, slot)),
            Self::Scoped(id) => {
                let bits = crate::scope_env::access::read_scoped(ctx, *id)?
                    .expect("scoped binding has a base here");
                Ok(ctx.block().bitcast_i64_to_double(&bits))
            }
            Self::BoxedLocal(box_slot) => {
                let blk = ctx.block();
                let box_ptr = blk.load(I64, box_slot);
                let bits = blk.call(I64, "js_box_get_bits", &[(I64, &box_ptr)]);
                Ok(blk.bitcast_i64_to_double(&bits))
            }
            Self::Captured { id, index, boxed } => {
                if *boxed {
                    let cell = crate::expr::load_boxed_local_pointer(ctx, *id)?
                        .expect("boxed capture has a cell here");
                    let bits = ctx.block().call(I64, "js_box_get_bits", &[(I64, &cell)]);
                    return Ok(ctx.block().bitcast_i64_to_double(&bits));
                }
                let closure_ptr =
                    current_closure_ptr_value(ctx, "captured string self-append load")?;
                let index = index.to_string();
                let bits = ctx.block().call(
                    I64,
                    "js_closure_get_capture_bits",
                    &[(I64, &closure_ptr), (I32, &index)],
                );
                Ok(ctx.block().bitcast_i64_to_double(&bits))
            }
        }
    }

    fn store(&self, ctx: &mut FnCtx<'_>, value: &str) -> Result<()> {
        match self {
            Self::LocalSlot(slot) => ctx.block().store(DOUBLE, value, slot),
            Self::ModuleGlobal(slot) => emit_root_nanbox_store_on_block(ctx.block(), value, slot),
            Self::Scoped(id) => {
                // The rhs and append helper can collect: the base is loaded
                // fresh here.
                let value_bits = ctx.block().bitcast_double_to_i64(value);
                crate::scope_env::access::write_scoped(ctx, *id, &value_bits)?;
            }
            Self::BoxedLocal(box_slot) => {
                let blk = ctx.block();
                let box_ptr = blk.load(I64, box_slot);
                let value_bits = blk.bitcast_double_to_i64(value);
                blk.call_void("js_box_set_bits", &[(I64, &box_ptr), (I64, &value_bits)]);
                // js_box_set_bits owns the precise cell barrier.
            }
            Self::Captured { id, index, boxed } => {
                // Reload through the same cell-owner accessor used by ordinary
                // boxed reads/writes; the rhs and append helper can collect.
                if *boxed {
                    let cell = crate::expr::load_boxed_local_pointer(ctx, *id)?
                        .expect("boxed capture has a cell here");
                    let value_bits = ctx.block().bitcast_double_to_i64(value);
                    ctx.block()
                        .call_void("js_box_set_bits", &[(I64, &cell), (I64, &value_bits)]);
                    // js_box_set_bits owns the precise cell barrier.
                } else {
                    let closure_ptr =
                        current_closure_ptr_value(ctx, "captured string self-append store")?;
                    let index = index.to_string();
                    let value_bits = ctx.block().bitcast_double_to_i64(value);
                    ctx.block().call_void(
                        "js_closure_set_capture_bits",
                        &[(I64, &closure_ptr), (I32, &index), (I64, &value_bits)],
                    );
                    // The runtime capture setter owns the precise slot barrier.
                }
            }
        }
        Ok(())
    }
}

/// Whether `local_id` has storage that can be read-modify-written by the
/// amortized string append lowering.
pub(crate) fn can_lower_string_self_append(ctx: &FnCtx<'_>, local_id: u32) -> bool {
    StringAppendTarget::for_local(ctx, local_id).is_some()
}

/// Lower `s = s + rhs`, which builds a string in place in a loop
/// (`js_string_append_chain`). The declared type of `s` selects this lowering
/// and proves nothing.
pub(crate) fn lower_string_self_append(
    ctx: &mut FnCtx<'_>,
    local_id: u32,
    add: &Expr,
) -> Result<String> {
    let Expr::Binary { left, right, .. } = add else {
        bail!("string self-append: not an addition");
    };
    let [lhs, rhs] = add_operands(ctx, add, [left, right]);
    // `s += a + "," + b`: the operands of a right side that is a string go
    // behind `s` one by one.
    let is_add = matches!(
        rhs.expr,
        Expr::Binary {
            op: perry_hir::BinaryOp::Add,
            ..
        }
    );
    if is_add {
        if let Some(mut parts) = flatten_string_add_chain(ctx, rhs.expr) {
            if parts.len() < CONCAT_CHAIN_MAX_PARTS && chain_fold_is_sound(ctx, &parts) {
                parts.insert(0, lhs);
                return lower_string_append_parts(ctx, local_id, &parts, AppendOrder::RightFirst);
            }
        }
    }
    let converts = chain_part_needs_default_primitive(ctx, rhs);
    let part = rhs;
    let rhs = part.expr;
    let target = StringAppendTarget::for_local(ctx, local_id)
        .ok_or_else(|| anyhow!("string self-append: local {} not in scope", local_id))?;
    let lhs = target.load(ctx)?;
    let collects = operand_may_collect(ctx, rhs);
    let length = length_before_rhs(ctx, local_id, &lhs, &[(rhs, collects)]);
    with_rooted_group(ctx, 0, |ctx, group| {
        let mut lhs_root = group.adopt_emitted(ctx, Repr::Boxed, &lhs, collects);
        let mut value = lower_expr(ctx, rhs)?;
        if let Some(length) = &length {
            let value_root = group.adopt_emitted(ctx, Repr::Boxed, &value, true);
            lhs_root = cut_to_length_before_rhs(ctx, group, lhs_root, length);
            value = group.reread_emitted(ctx, value_root);
        }
        let lhs = group.reread_emitted(ctx, lhs_root);

        // Only a heap string grows in place, by a value that needs no
        // conversion. The full `+` decides everything else.
        let append_idx = ctx.new_block("strapp.append");
        let other_idx = ctx.new_block("strapp.other");
        let merge_idx = ctx.new_block("strapp.merge");
        let append_label = ctx.block_label(append_idx);
        let other_label = ctx.block_label(other_idx);
        let merge_label = ctx.block_label(merge_idx);
        let lhs_bits = ctx.block().bitcast_double_to_i64(&lhs);
        let other = if converts {
            let bits = ctx.block().bitcast_double_to_i64(&value);
            emit_value_needs_conversion(ctx, &bits)
        } else {
            witness_plain_part(ctx, part, &value);
            "false".to_string()
        };
        let blk = ctx.block();
        let tag = blk.lshr(I64, &lhs_bits, "48");
        // Emitted inline for speed; `value/string_word.rs` is the runtime's copy.
        let is_heap = blk.icmp_eq(I64, &tag, crate::nanbox::STRING_TAG_TOP16_I64);
        let grows = blk.select(I1, &other, I1, "false", &is_heap);
        blk.cond_br(&grows, &append_label, &other_label);

        ctx.current_block = append_idx;
        let appended = emit_append_to_heap_string(ctx, &lhs, &value);
        let append_pred = ctx.block().label.clone();
        ctx.block().br(&merge_label);

        ctx.current_block = other_idx;
        if converts {
            // The conversion of an object can run code that appends to `s`.
            crate::expr::emit_string_addref_if_heap_string(ctx, &lhs);
        }
        let added = ctx.block().call(
            DOUBLE,
            "js_string_concat_box",
            &[(DOUBLE, &lhs), (DOUBLE, &value)],
        );
        let other_pred = ctx.block().label.clone();
        ctx.block().br(&merge_label);

        ctx.current_block = merge_idx;
        let result = ctx
            .block()
            .phi(DOUBLE, &[(&appended, &append_pred), (&added, &other_pred)]);
        target.store(ctx, &result)?;
        Ok(result)
    })
}

/// `lhs`, a heap string, with `value`, a string or a number, behind it. The
/// text of an inline ASCII string is one store when `lhs` has one owner and
/// room, which is most of a loop that adds characters or short words.
fn emit_append_to_heap_string(ctx: &mut FnCtx<'_>, lhs: &str, value: &str) -> String {
    use crate::nanbox::POINTER_MASK_I64;
    // The offsets of `StringHeader`, and the longest text that can grow here
    // without the check of the length limit.
    const BYTE_LEN: &str = "4";
    const CAPACITY: &str = "8";
    const REFCOUNT: &str = "12";
    const FLAGS: &str = "16";
    const TEXT: &str = "20";
    const LONGEST: &str = "268435456";
    // `STRING_FLAG_HAS_LONE_SURROGATES | STRING_FLAG_WTF8_VALIDATED`: the flags
    // that hold when plain ASCII text is added.
    const KEPT_FLAGS: &str = "5";

    let owner_idx = ctx.new_block("strapp.short");
    let store_idx = ctx.new_block("strapp.store");
    let call_idx = ctx.new_block("strapp.call");
    let done_idx = ctx.new_block("strapp.done");
    let owner_label = ctx.block_label(owner_idx);
    let store_label = ctx.block_label(store_idx);
    let call_label = ctx.block_label(call_idx);
    let done_label = ctx.block_label(done_idx);

    let (short, is_short) = crate::expr::short_string::emit_inline_ascii_test(ctx, value);
    ctx.block().cond_br(&is_short, &owner_label, &call_label);

    ctx.current_block = owner_idx;
    let blk = ctx.block();
    let lhs_bits = blk.bitcast_double_to_i64(lhs);
    let handle = blk.and(I64, &lhs_bits, POINTER_MASK_I64);
    let header = blk.inttoptr(I64, &handle);
    let field = |ctx: &mut FnCtx<'_>, offset: &str| {
        let at = ctx.block().gep(I8, &header, &[(I64, offset)]);
        (ctx.block().load(I32, &at), at)
    };
    let (refcount, _) = field(ctx, REFCOUNT);
    let (byte_len, byte_len_at) = field(ctx, BYTE_LEN);
    let (capacity, _) = field(ctx, CAPACITY);
    let blk = ctx.block();
    let owned = blk.icmp_eq(I32, &refcount, "1");
    // The store writes eight bytes.
    let end = blk.add(I32, &byte_len, "8");
    let fits = blk.icmp_ule(I32, &end, &capacity);
    let is_small = blk.icmp_ult(I32, &byte_len, LONGEST);
    let ok = blk.and(I1, &owned, &fits);
    let ok = blk.and(I1, &ok, &is_small);
    blk.cond_br(&ok, &store_label, &call_label);

    ctx.current_block = store_idx;
    let (units, units_at) = field(ctx, "0");
    let (flags, flags_at) = field(ctx, FLAGS);
    let blk = ctx.block();
    let text = blk.gep(I8, &header, &[(I64, TEXT)]);
    let from = blk.zext(I32, &byte_len, I64);
    let free = blk.gep(I8, &text, &[(I64, &from)]);
    blk.store_aligned(I64, &short.payload, &free, 1);
    let added = blk.trunc(I64, &short.len, I32);
    let byte_len = blk.add(I32, &byte_len, &added);
    blk.store(I32, &byte_len, &byte_len_at);
    let units = blk.add(I32, &units, &added);
    blk.store(I32, &units, &units_at);
    let flags = blk.and(I32, &flags, KEPT_FLAGS);
    blk.store(I32, &flags, &flags_at);
    blk.br(&done_label);

    ctx.current_block = call_idx;
    let operands = [lhs, value].map(|operand| ConcatPartArg::Value(operand.to_string()));
    let called = emit_operand_slots_call(ctx, "js_string_append_chain", &operands);
    let call_pred = ctx.block().label.clone();
    ctx.block().br(&done_label);

    ctx.current_block = done_idx;
    ctx.block()
        .phi(DOUBLE, &[(lhs, &store_label), (&called, &call_pred)])
}

/// The length of the heap string in `value`; 0 for any other value.
fn heap_string_length(ctx: &mut FnCtx<'_>, value: &str) -> String {
    use crate::nanbox::{POINTER_MASK_I64, STRING_TAG_TOP16_I64};
    let blk = ctx.block();
    let bits = blk.bitcast_double_to_i64(value);
    let tag = blk.lshr(I64, &bits, "48");
    // Emitted inline for speed; `value/string_word.rs` is the runtime's copy.
    let is_heap = blk.icmp_eq(I64, &tag, STRING_TAG_TOP16_I64);
    let handle = blk.and(I64, &bits, POINTER_MASK_I64);
    let handle = blk.select(I1, &is_heap, I64, &handle, "0");
    blk.safe_load_i32_from_ptr(&handle)
}

/// The length of `lhs`, the left side of `s += rhs`, when a part of `rhs` can
/// append to `s` too: `s += (s += "b")`, `s += f()`. That append grows the
/// string in place, so `lhs` would no longer be the value `s` had before `rhs`.
/// Each part comes with whether it may run code.
fn length_before_rhs(
    ctx: &mut FnCtx<'_>,
    id: u32,
    lhs: &str,
    rhs: &[(&Expr, bool)],
) -> Option<String> {
    let may_grow = rhs
        .iter()
        .any(|(part, runs_code)| *runs_code && !operand_keeps_string(ctx, part, id));
    may_grow.then(|| heap_string_length(ctx, lhs))
}

/// The root of the left side as it was before `rhs`: a string that is longer
/// than `length` ([`length_before_rhs`]) by now is cut back to it, in a copy.
fn cut_to_length_before_rhs(
    ctx: &mut FnCtx<'_>,
    group: &mut RootedGroup<'_>,
    lhs_root: EmittedValue,
    length: &str,
) -> EmittedValue {
    let lhs = group.reread_emitted(ctx, lhs_root);
    let length_now = heap_string_length(ctx, &lhs);
    let grown = ctx.block().icmp_ne(I32, &length_now, length);
    let kept_pred = ctx.block().label.clone();
    let cut_idx = ctx.new_cold_block("strapp.cut");
    let done_idx = ctx.new_block("strapp.uncut");
    let cut_label = ctx.block_label(cut_idx);
    let done_label = ctx.block_label(done_idx);
    ctx.block().cond_br(&grown, &cut_label, &done_label);

    ctx.current_block = cut_idx;
    let bits = ctx.block().bitcast_double_to_i64(&lhs);
    let handle = ctx.block().and(I64, &bits, crate::nanbox::POINTER_MASK_I64);
    let prefix = ctx.block().call(
        I64,
        "js_string_slice",
        &[(I64, &handle), (I32, "0"), (I32, length)],
    );
    let prefix = nanbox_string_inline(ctx.block(), &prefix);
    let cut_pred = ctx.block().label.clone();
    ctx.block().br(&done_label);

    ctx.current_block = done_idx;
    let value = ctx
        .block()
        .phi(DOUBLE, &[(&lhs, &kept_pred), (&prefix, &cut_pred)]);
    group.adopt_emitted(ctx, Repr::Boxed, &value, true)
}

/// Evaluating `part` of an append chain, or converting its value, can collect.
fn append_part_may_collect(ctx: &FnCtx<'_>, part: ChainPart<'_>) -> bool {
    operand_may_collect(ctx, part.expr) || chain_part_needs_default_primitive(ctx, part)
}

/// Which `+` takes `s` in an append of several operands.
#[derive(Clone, Copy, PartialEq)]
pub(crate) enum AppendOrder {
    /// `s = s + a + b`: the first `+`.
    LeftFirst,
    /// `s += a + b`: the last one, after the operands are one string.
    RightFirst,
}

/// Lower an append to `s`, the first of `parts`; the result is a string. `s` is
/// an owner read, so it retains the unique-string bit; the runtime either grows
/// that value in place or allocates the complete result once.
pub(crate) fn lower_string_append_parts(
    ctx: &mut FnCtx<'_>,
    local_id: u32,
    parts: &[ChainPart<'_>],
    order: AppendOrder,
) -> Result<String> {
    concat_operand::with_chain_operands(parts, || {
        lower_marked_append_parts(ctx, local_id, parts, order)
    })
}

fn lower_marked_append_parts(
    ctx: &mut FnCtx<'_>,
    local_id: u32,
    parts: &[ChainPart<'_>],
    order: AppendOrder,
) -> Result<String> {
    debug_assert!(parts.len() >= 3);
    debug_assert!(parts.len() <= CONCAT_CHAIN_MAX_PARTS);
    let chain = &parts[1..];
    const CONVERT: &str = "js_to_primitive_default_for_add";

    let target = StringAppendTarget::for_local(ctx, local_id)
        .ok_or_else(|| anyhow!("string append: local {} not in scope", local_id))?;
    let lhs = target.load(ctx)?;
    witness_plain_part(ctx, parts[0], &lhs);
    let collects: Vec<bool> = chain
        .iter()
        .map(|part| append_part_may_collect(ctx, *part))
        .collect();
    let evaluated: Vec<(&Expr, bool)> = chain
        .iter()
        .zip(&collects)
        .map(|(part, collects)| (part.expr, *collects))
        .collect();
    let mut length = length_before_rhs(ctx, local_id, &lhs, &evaluated);
    let converts_lhs = chain_part_needs_default_primitive(ctx, parts[0]);
    let converts: Vec<bool> = chain
        .iter()
        .map(|part| chain_part_needs_default_primitive(ctx, *part))
        .collect();
    let suffix: Vec<&Expr> = chain
        .iter()
        .map(|part| chain_part_without_redundant_coerce(ctx, part.expr))
        .collect();
    let last = suffix.len() - 1;
    // `a + b` evaluates both before it converts either.
    let first_pair = order == AppendOrder::RightFirst && converts[0];

    with_rooted_group(ctx, suffix.len() + 1, |ctx, group| {
        let mut lhs_root = group.adopt_emitted(
            ctx,
            Repr::Boxed,
            &lhs,
            collects.contains(&true) || converts_lhs,
        );
        let mut roots = Vec::with_capacity(suffix.len());
        for (index, part) in suffix.iter().enumerate() {
            let keep = collects[index + 1..].contains(&true) || length.is_some() || converts_lhs;
            let mut value = lower_expr(ctx, part)?;
            witness_plain_part(ctx, chain[index], &value);
            if index == 0 && first_pair {
                roots.push(group.adopt_emitted(ctx, Repr::Boxed, &value, true));
                continue;
            }
            let keep = keep
                && !is_chain_literal(part)
                && !crate::rooting::expr_is_inert_primitive(ctx, part);
            if index == 1 && first_pair {
                let second = group.adopt_emitted(ctx, Repr::Boxed, &value, true);
                let first = group.reread_emitted(ctx, roots[0]);
                let first = emit_convert_tested(ctx, &first, CONVERT, !converts[1]);
                roots[0] = group.adopt_emitted(ctx, Repr::Boxed, &first, true);
                value = group.reread_emitted(ctx, second);
                if converts[1] {
                    value = emit_convert_tested(ctx, &value, CONVERT, false);
                    let second = group.adopt_emitted(ctx, Repr::Boxed, &value, true);
                    let first = group.reread_emitted(ctx, roots[0]);
                    emit_symbol_check_tested(ctx, &first);
                    value = group.reread_emitted(ctx, second);
                    emit_symbol_check_tested(ctx, &value);
                }
            } else if converts[index] {
                // Each `+` converts its operand before the next one is evaluated.
                value = emit_convert_tested(ctx, &value, CONVERT, true);
            }
            roots.push(group.adopt_emitted(ctx, Repr::Boxed, &value, keep));
            // The `+` that takes `s` converts it after its right operand, which
            // is a string: `s` is not known to be one.
            let takes_lhs = match order {
                AppendOrder::LeftFirst => 0,
                AppendOrder::RightFirst => last,
            };
            if index == takes_lhs && converts_lhs {
                if let Some(length) = &length {
                    lhs_root = cut_to_length_before_rhs(ctx, group, lhs_root, length);
                }
                let lhs = group.reread_emitted(ctx, lhs_root);
                let lhs = emit_convert_tested(ctx, &lhs, CONVERT, true);
                lhs_root = group.adopt_emitted(ctx, Repr::Boxed, &lhs, true);
                length = length.map(|_| heap_string_length(ctx, &lhs));
            }
        }
        if let Some(length) = &length {
            lhs_root = cut_to_length_before_rhs(ctx, group, lhs_root, length);
        }

        let mut operands = Vec::with_capacity(suffix.len() + 1);
        operands.push(ConcatPartArg::Value(group.reread_emitted(ctx, lhs_root)));
        for (part, root) in suffix.iter().zip(roots) {
            operands.push(match chain_literal_part(ctx, part) {
                Some(literal) => ConcatPartArg::Literal(literal),
                None => ConcatPartArg::Value(group.reread_emitted(ctx, root)),
            });
        }
        let result = emit_operand_slots_call(ctx, "js_string_append_chain", &operands);
        target.store(ctx, &result)?;
        Ok(result)
    })
}

/// Repsel Phase 3a: is this expression PROVEN to lower to a heap-tagged
/// (`STRING_TAG`) NaN-box — never SSO bits, never a non-string? String
/// literals load the interned pool handle (`@.str.N.handle`, always a heap
/// `StringHeader` from `js_string_from_bytes`). Deliberately NOT included:
/// `Binary Add` string results — the pairwise concat lowering returns
/// `js_string_concat_box`, which assembles ≤5-byte ASCII results as SSO bits —
/// and, since #10762, `String(x)` / `${x}` for the same reason: they lower to
/// `js_string_coerce_box` / `js_template_string_coerce_box`, which return a
/// short number's text as SSO bits. Those two are proven STRINGS, just not
/// proven HEAP strings, so they take the two-arm dispatch below instead.
fn proven_heap_string_operand(_ctx: &FnCtx<'_>, e: &Expr) -> bool {
    match e {
        // A short ASCII literal's value is its inline string, not the pool's
        // heap string (`short_string::canonical_literal`).
        Expr::String(s) => crate::expr::short_string::canonical_literal(s).is_none(),
        Expr::WtfString(_) => true,
        Expr::Conditional {
            then_expr,
            else_expr,
            ..
        } => {
            proven_heap_string_operand(_ctx, then_expr)
                && proven_heap_string_operand(_ctx, else_expr)
        }
        _ => false,
    }
}

/// Repsel Phase 3a: operand → raw `StringHeader*` handle for the string
/// helpers, tag-dispatched:
///
/// - proven heap-tagged operand (see `proven_heap_string_operand`) → inline
///   `bitcast; and POINTER_MASK` — zero calls;
/// - canonical-Str `LocalGet`, or a `String(x)` / `${x}` coercion (a proven
///   string that may be SSO, #10762) → 2-arm dispatch: heap `STRING_TAG`
///   bits → bare `and POINTER_MASK` (hot arm, no call); anything else (SSO
///   bits, annotation lie) → the legacy `js_get_string_pointer_unified` (which
///   interns SSO — cold);
/// - everything else (or flag off) → the legacy unified call, unchanged.
///
/// #7128: the two arms are on separate knobs, because only the second one is
/// about a selected representation. The proven-heap arm keys on the operand's
/// static type and fires with zero canonical-`Str` locals in the program.
pub(crate) fn str_operand_handle_tag_dispatched(
    ctx: &mut FnCtx<'_>,
    object: &Expr,
    recv_box: &str,
) -> String {
    use crate::nanbox::POINTER_MASK_I64;
    // A literal: the pool's heap string of its text, whose value may be its
    // inline string (the same text). One load, no call.
    if let Expr::String(s) = object {
        if crate::expr::short_string::canonical_literal(s).is_some() {
            return crate::expr::short_string::literal_pool_handle(ctx, s);
        }
    }
    if crate::expr::static_string_lowering_enabled() && proven_heap_string_operand(ctx, object) {
        let bits = ctx.block().bitcast_double_to_i64(recv_box);
        return ctx.block().and(I64, &bits, POINTER_MASK_I64);
    }
    let canonical = crate::expr::canonical_str_locals_enabled()
        && matches!(
            object, Expr::LocalGet(id) if crate::expr::local_is_canonical_str(ctx, *id)
        );
    let coerced = crate::expr::static_string_lowering_enabled()
        && matches!(
            object,
            Expr::StringCoerce(_) | Expr::TemplateStringCoerce(_)
        );
    if !canonical && !coerced {
        return unbox_str_handle(ctx.block(), recv_box);
    }
    let bits = ctx.block().bitcast_double_to_i64(recv_box);
    let tag = ctx.block().lshr(I64, &bits, "48");
    let is_heap = ctx
        .block()
        .icmp_eq(I64, &tag, crate::nanbox::STRING_TAG_TOP16_I64);

    let heap_idx = ctx.new_block("strrecv.heap");
    let cold_idx = ctx.new_cold_block("strrecv.cold");
    let merge_idx = ctx.new_block("strrecv.merge");
    let heap_label = ctx.block_label(heap_idx);
    let cold_label = ctx.block_label(cold_idx);
    let merge_label = ctx.block_label(merge_idx);
    ctx.block().cond_br(&is_heap, &heap_label, &cold_label);

    ctx.current_block = heap_idx;
    let h_heap = ctx.block().and(I64, &bits, POINTER_MASK_I64);
    let heap_pred = ctx.block().label.clone();
    ctx.block().br(&merge_label);

    ctx.current_block = cold_idx;
    let h_cold = unbox_str_handle(ctx.block(), recv_box);
    let cold_pred = ctx.block().label.clone();
    ctx.block().br(&merge_label);

    ctx.current_block = merge_idx;
    ctx.block()
        .phi(I64, &[(&h_heap, &heap_pred), (&h_cold, &cold_pred)])
}

/// Lower a static `s1 + s2` string concatenation. Both operands must
/// already be statically string-typed (caller's responsibility — see
/// `is_string_expr`).
///
/// Pattern:
/// ```llvm
/// ; %l_box and %r_box are NaN-boxed strings (double values with STRING_TAG)
/// %l_bits = bitcast double %l_box to i64
/// %l_handle = and i64 %l_bits, 281474976710655   ; POINTER_MASK_I64
/// %r_bits = bitcast double %r_box to i64
/// %r_handle = and i64 %r_bits, 281474976710655
/// %result_handle = call i64 @js_string_concat(i64 %l_handle, i64 %r_handle)
/// %result_box = call double @js_nanbox_string(i64 %result_handle)
/// ```
///
/// The bitcast+and is the inline-fast unboxing pattern. We avoid calling
/// the slower `js_nanbox_get_pointer` (which does the same thing in Rust)
/// to keep concat hot-path overhead minimal.
pub(crate) fn lower_string_concat(
    ctx: &mut FnCtx<'_>,
    left: &Expr,
    right: &Expr,
) -> Result<String> {
    // #6951: the left operand is
    // a heap string in an SSA register across the right operand's evaluation.
    // A `charAt` operand answers an inline string here, so the pair below
    // can be built at the site (`expr/short_string.rs`).
    crate::expr::short_string::with_char_operands(&[left, right], || {
        with_operands_rooted(ctx, &[left, right], |ctx, values| {
            // SSO-aware: the operands go NaN-boxed, so SSO operands stay
            // inline (no materialise-to-heap defeat) and the result is
            // NaN-boxed — SSO when the total fits 5 bytes, heap-pointer
            // otherwise. Saves up to 3 heap allocations per concat on hot
            // paths like ABC451D's recursive `before + after` (1.4M concats
            // with 1-9 byte operands). Two inline ASCII operands of at most
            // five bytes together are joined at the site; every other pair
            // calls `js_string_concat_box`.
            Ok(crate::expr::short_string::emit_concat_box_pair(
                ctx, &values[0], &values[1],
            ))
        })
    })
}

/// Cap the per-call part count for the n-way fold. Must match the
/// runtime's `MAX_PARTS` in `string/concat_parts.rs`. 32 covers every
/// realistic CSV / log-line / template chain in user code.
pub(crate) const CONCAT_CHAIN_MAX_PARTS: usize = 32;

/// One operand of a flattened `a + b + c`.
#[derive(Clone, Copy)]
pub(crate) struct ChainPart<'a> {
    pub expr: &'a Expr,
    /// The facts: its value is never an object nor a Symbol
    /// (`ElisionFacts::plain_operands`).
    plain: bool,
}

/// The operands of `add`, a `+`, each with what the facts say of it.
pub(crate) fn add_operands<'a>(
    ctx: &FnCtx<'_>,
    add: &Expr,
    [left, right]: [&'a Expr; 2],
) -> [ChainPart<'a>; 2] {
    let mask = crate::verify_facts::zero_sign::binary_site_key(add)
        .and_then(|key| ctx.wpfacts.plain_operands.get(&key).copied())
        .unwrap_or(0);
    [(left, 1), (right, 2)].map(|(expr, side)| ChainPart {
        expr,
        plain: mask & side != 0,
    })
}

/// Check mode: the value of `part` is what the facts say, where their word is
/// what leaves its conversion out.
fn witness_plain_part(ctx: &mut FnCtx<'_>, part: ChainPart<'_>, value: &str) {
    if part.plain && part_may_need_conversion(ctx, part.expr) {
        crate::verify_facts::plain_operand(ctx, value);
    }
}

/// Try to flatten a left-spine of `Binary { Add }` nodes where every Add
/// has at least one statically-string operand. Returns the parts in
/// left-to-right (source-order) order. Returns `None` if the chain is
/// shorter than the existing pairwise fast path's preference, has too
/// many parts, or contains an Add node where neither side is statically
/// string (which would risk numeric semantics under JS spec).
///
/// Caller passes the OUTERMOST Add. If its left child is itself a
/// string-shaped Add, we recurse into it; right children are always leaves in
/// our flat representation.
pub(crate) fn flatten_string_add_chain<'a>(
    ctx: &FnCtx<'_>,
    add: &'a Expr,
) -> Option<Vec<ChainPart<'a>>> {
    use perry_hir::BinaryOp;

    let Expr::Binary { left, right, .. } = add else {
        return None;
    };
    let [mut cur, right] = add_operands(ctx, add, [left, right]);
    let mut parts: Vec<ChainPart<'a>> = Vec::with_capacity(8);
    parts.push(right);

    // Walk down the left spine. At each step, the current `cur` was the
    // left child of an Add we already accepted — so we know `cur + ...`
    // is string-shaped at the level above. We need each Add we descend
    // INTO to itself be string-shaped (≥1 statically-string operand), so
    // the entire chain has unambiguous string semantics.
    loop {
        match cur.expr {
            Expr::Binary {
                op: BinaryOp::Add,
                left: l,
                right: r,
                ..
            } => {
                let l_str = crate::type_analysis::string_value_is_runtime_guaranteed(ctx, l);
                let r_str = crate::type_analysis::string_value_is_runtime_guaranteed(ctx, r);
                if !l_str && !r_str {
                    // Stop the descent — this Add isn't unambiguously
                    // string-shaped. Treat the entire `cur` subtree as
                    // one opaque part.
                    parts.push(cur);
                    break;
                }
                let [l, r] = add_operands(ctx, cur.expr, [l, r]);
                parts.push(r);
                cur = l;
                if parts.len() >= CONCAT_CHAIN_MAX_PARTS {
                    return None;
                }
            }
            _ => {
                parts.push(cur);
                break;
            }
        }
    }

    parts.reverse();
    Some(parts)
}

/// May the flattened `p1 + p2 + … + pN` chain be handed to
/// `js_string_concat_parts`, which formats EVERY part as a string? (#7837)
///
/// The fold reproduces the source tree `(((p1 + p2) + p3) …)` only when that
/// tree really is all-concat. Exactly one node can fail that: `p1 + p2`. If
/// either of those is genuinely a string the node concatenates, its result is
/// a string, and every later `+` concatenates too, whatever the later parts
/// hold. If neither is, the node may be a numeric ADD — and then
/// `const a: string = (42 as any), b: string = (99 as any); a + b + "x"` is
/// `"141x"` in Node while the fold prints `"4299x"`.
///
/// So the head pair needs a proof, not an annotation. A chain that fails this
/// simply falls through to the pairwise lowering, where `js_string_concat_box`
/// resolves each node from the runtime tags.
pub(crate) fn chain_fold_is_sound(ctx: &FnCtx<'_>, parts: &[ChainPart<'_>]) -> bool {
    parts
        .iter()
        .take(2)
        .any(|p| crate::type_analysis::string_value_is_runtime_guaranteed(ctx, p.expr))
}

/// Drop a `ToString` wrapper the parts entry's own formatting makes redundant.
///
/// The template desugaring wraps every substitution in `TemplateStringCoerce` so it is
/// toString-first rather than `+`'s valueOf-first (#6078). For a value already
/// proven a string the coercion is the identity, and for a number that cannot
/// be a heap pointer the parts entry writes `Number::toString` itself
/// (`stack_number_formatting_matches_js_format_f64` pins the text).
///
/// Only a proof drops the wrapper. An erased `number` annotation may hold an
/// object, whose `toString` has to run before the next operand is evaluated,
/// or a Symbol; such an operand is tested where it is evaluated instead
/// (`concat_operand.rs`).
fn chain_part_without_redundant_coerce<'a>(ctx: &FnCtx<'_>, part: &'a Expr) -> &'a Expr {
    let (Expr::StringCoerce(inner) | Expr::TemplateStringCoerce(inner)) = part else {
        return part;
    };
    let is_string = crate::type_analysis::string_value_is_runtime_guaranteed(ctx, inner);
    let is_plain_number = crate::type_analysis::is_numeric_expr(ctx, inner)
        && crate::expr::expr_produces_non_pointer_bits_by_construction(ctx, inner);
    if is_string || is_plain_number {
        inner
    } else {
        part
    }
}

/// A template substitution already performs ToString (string hint) while it
/// is evaluated. An ordinary `+` operand instead needs ToPrimitive(default),
/// unless its runtime value is already known to be primitive.
fn chain_part_needs_default_primitive(ctx: &FnCtx<'_>, part: ChainPart<'_>) -> bool {
    !part.plain && part_may_need_conversion(ctx, part.expr)
}

/// [`chain_part_needs_default_primitive`] without the word of the facts.
fn part_may_need_conversion(ctx: &FnCtx<'_>, part: &Expr) -> bool {
    !matches!(part, Expr::StringCoerce(_))
        && !crate::type_analysis::string_value_is_runtime_guaranteed(ctx, part)
        && !crate::expr::expr_produces_non_pointer_bits_by_construction(ctx, part)
}

/// A string literal operand of a concat chain, passed to the runtime as
/// `(rodata address, byte length, UTF-16 length)` instead of as a heap handle.
/// The bytes are the literal's own `.str.N.bytes` constant, which the module
/// already emits for the string pool; nothing is recorded per site.
#[derive(Clone)]
pub(crate) struct LiteralPart {
    /// The literal's text as a constant `i64` address operand.
    address: String,
    byte_len: usize,
    utf16_len: usize,
}

/// One operand of `js_string_concat_parts`.
pub(crate) enum ConcatPartArg {
    Value(String),
    Literal(LiteralPart),
}

/// The literal form of `part`, when it is a source string literal. A source
/// `Expr::String` is valid UTF-8 with no lone surrogate (`Expr::WtfString` is
/// the other kind and stays a value operand).
pub(crate) fn chain_literal_part(ctx: &mut FnCtx<'_>, part: &Expr) -> Option<LiteralPart> {
    let Expr::String(text) = part else {
        return None;
    };
    let utf16_len = text.encode_utf16().count();
    if text.len() >= (1 << 31) || utf16_len >= (1 << 31) {
        return None;
    }
    let idx = ctx.strings.intern(text);
    let entry = ctx.strings.entry(idx);
    // An executable's literals are image-resident string objects: the text is
    // the 20 bytes after the record's `StringHeader`, already in the binary.
    // Pointing at it adds no data. A library output (`dylib`/`staticlib`)
    // creates its literals at run time and keeps the pool's `.rodata` bytes.
    let address = if ctx.strings.image_literals() {
        format!(
            "ptrtoint (ptr getelementptr (i8, ptr {}, i64 20) to i64)",
            crate::codegen::string_pool_image_pointer(entry)
        )
    } else {
        format!("ptrtoint (ptr @{} to i64)", entry.bytes_global)
    };
    Some(LiteralPart {
        address,
        byte_len: entry.byte_len,
        utf16_len,
    })
}

/// Whether `part` is a source string literal `chain_literal_part` accepts.
pub(crate) fn is_chain_literal(part: &Expr) -> bool {
    matches!(part, Expr::String(text)
        if text.len() < (1 << 31) && text.encode_utf16().count() < (1 << 31))
}

/// The literal's address as a constant operand.
pub(crate) fn literal_address_operand(literal: &LiteralPart) -> String {
    literal.address.clone()
}

/// `byte_len | utf16_len << 32`, as the signed immediate the IR spells.
pub(crate) fn literal_meta_operand(literal: &LiteralPart) -> String {
    let meta = (literal.byte_len as u64) | ((literal.utf16_len as u64) << 32);
    (meta as i64).to_string()
}

/// Whether `bits` is neither a number nor a string. Those two are their own
/// primitives, are never a Symbol, and the parts entry writes their text. The
/// tags of all other values are the ones between the two string tags, and that
/// of a native handle.
fn emit_value_needs_conversion(ctx: &mut FnCtx<'_>, bits: &str) -> String {
    use crate::nanbox::{BIGINT_TAG, HANDLE_TAG, STRING_TAG};
    let (first, end) = (BIGINT_TAG >> 48, STRING_TAG >> 48);
    let blk = ctx.block();
    let top16 = blk.lshr(I64, bits, "48");
    let from_first = blk.sub(I64, &top16, &first.to_string());
    let is_between = blk.icmp_ult(I64, &from_first, &(end - first).to_string());
    let is_handle = blk.icmp_eq(I64, &top16, &(HANDLE_TAG >> 48).to_string());
    blk.or(I1, &is_between, &is_handle)
}

/// `convert(raw)` behind one inline test of the live bits: a number or a string
/// goes to the parts entry as it is. `throw_if_symbol`: the `+` ends with this
/// conversion, so a Symbol throws here.
pub(crate) fn emit_convert_tested(
    ctx: &mut FnCtx<'_>,
    raw: &str,
    convert: &str,
    throw_if_symbol: bool,
) -> String {
    let bits = ctx.block().bitcast_double_to_i64(raw);
    let needs = emit_value_needs_conversion(ctx, &bits);
    let call_idx = ctx.new_cold_block("cat.prim.call");
    let merge_idx = ctx.new_block("cat.prim.merge");
    let call_label = ctx.block_label(call_idx);
    let merge_label = ctx.block_label(merge_idx);
    let pred = ctx.block().label.clone();
    ctx.block().cond_br(&needs, &call_label, &merge_label);

    ctx.current_block = call_idx;
    let converted = ctx.block().call(DOUBLE, convert, &[(DOUBLE, raw)]);
    if throw_if_symbol {
        ctx.block()
            .call_void("js_add_throw_if_symbol", &[(DOUBLE, &converted)]);
    }
    let call_pred = ctx.block().label.clone();
    ctx.block().br(&merge_label);

    ctx.current_block = merge_idx;
    ctx.block()
        .phi(DOUBLE, &[(raw, &pred), (&converted, &call_pred)])
}

/// `js_add_throw_if_symbol(value)` behind the same inline test.
fn emit_symbol_check_tested(ctx: &mut FnCtx<'_>, value: &str) {
    let bits = ctx.block().bitcast_double_to_i64(value);
    let needs = emit_value_needs_conversion(ctx, &bits);
    let call_idx = ctx.new_block("cat.sym.call");
    let done_idx = ctx.new_block("cat.sym.done");
    let call_label = ctx.block_label(call_idx);
    let done_label = ctx.block_label(done_idx);
    ctx.block().cond_br(&needs, &call_label, &done_label);
    ctx.current_block = call_idx;
    ctx.block()
        .call_void("js_add_throw_if_symbol", &[(DOUBLE, value)]);
    ctx.block().br(&done_label);
    ctx.current_block = done_idx;
}

/// A part that cannot be a Symbol: a literal, a proven runtime string, or a
/// value whose bits are non-pointer by construction.
fn chain_part_cannot_be_symbol(ctx: &FnCtx<'_>, part: &Expr, literal: bool) -> bool {
    literal
        || matches!(part, Expr::String(_) | Expr::WtfString(_))
        || crate::type_analysis::string_value_is_runtime_guaranteed(ctx, part)
        || crate::expr::expr_produces_non_pointer_bits_by_construction(ctx, part)
}

/// A string literal or a `ToString`.
pub(crate) fn is_literal_or_converted(e: &Expr) -> bool {
    matches!(
        e,
        Expr::String(_) | Expr::StringCoerce(_) | Expr::TemplateStringCoerce(_)
    )
}

/// `add`, which is `left + right` where one side is proven to be a string.
pub(crate) fn lower_string_pair(
    ctx: &mut FnCtx<'_>,
    add: &Expr,
    left: &Expr,
    right: &Expr,
) -> Result<String> {
    // `"" + n`: the text of a small integer is built inline, behind a test of
    // the value.
    if matches!(left, Expr::String(text) if text.is_empty()) {
        let value = lower_expr(ctx, right)?;
        return crate::expr::number_to_string_inline::emit_number_to_string_inline(
            ctx,
            &value,
            |ctx| {
                let empty = lower_expr(ctx, left)?;
                Ok(ctx.block().call(
                    DOUBLE,
                    "js_string_concat_box",
                    &[(DOUBLE, &empty), (DOUBLE, &value)],
                ))
            },
        );
    }
    if crate::concat_site_cache::admits(ctx, left, right) {
        return with_operands_rooted(ctx, &[left, right], |ctx, values| {
            crate::concat_site_cache::lower(ctx, &values[0], &values[1])
        });
    }
    let parts = add_operands(ctx, add, [left, right]);
    if let Some(joined) = lower_next_to_short_literal(ctx, parts)? {
        return Ok(joined);
    }
    // A `charAt` operand answers an inline string here (`expr/short_string.rs`).
    crate::expr::short_string::with_char_operands(&[left, right], || {
        lower_string_concat_chain(ctx, &parts)
    })
}

pub(crate) fn lower_string_concat_chain(
    ctx: &mut FnCtx<'_>,
    parts: &[ChainPart<'_>],
) -> Result<String> {
    concat_operand::with_chain_operands(parts, || lower_chain_parts(ctx, parts))
}

fn lower_chain_parts(ctx: &mut FnCtx<'_>, chain: &[ChainPart<'_>]) -> Result<String> {
    debug_assert!(chain.len() >= 2);
    debug_assert!(chain.len() <= CONCAT_CHAIN_MAX_PARTS);
    let needs_primitive: Vec<bool> = chain
        .iter()
        .map(|part| chain_part_needs_default_primitive(ctx, *part))
        .collect();
    let parts: Vec<&Expr> = chain
        .iter()
        .map(|part| chain_part_without_redundant_coerce(ctx, part.expr))
        .collect();
    let parts = parts.as_slice();
    // A literal has no value to convert, root or check: it goes to the runtime
    // as constant data. It is still LOWERED in its source position, and the
    // result simply unused, so the string pool interns literals in exactly the
    // order it always did (the image layout, and every address derived from
    // it, stays the same); the dead handle load is removed by the optimizer.
    let is_literal: Vec<bool> = parts.iter().map(|part| is_chain_literal(part)).collect();

    if needs_primitive.iter().any(|needed| *needed) {
        let may_be_symbol: Vec<bool> = parts
            .iter()
            .zip(&is_literal)
            .zip(chain)
            .map(|((part, literal), of)| {
                !of.plain && !chain_part_cannot_be_symbol(ctx, part, *literal)
            })
            .collect();
        return with_rooted_group(ctx, parts.len() + 2, |ctx, group| {
            // For the first Add, both operands are evaluated before either is
            // coerced. Later parts are evaluated and coerced one at a time,
            // before the next Add's right operand is evaluated.
            let mut first = Vec::with_capacity(2);
            for ((part, literal), of) in parts.iter().zip(&is_literal).zip(chain).take(2) {
                let raw = lower_expr(ctx, part)?;
                witness_plain_part(ctx, *of, &raw);
                if *literal {
                    first.push(None);
                    continue;
                }
                first.push(Some(group.adopt_emitted(ctx, Repr::Boxed, &raw, true)));
            }

            let mut converted = Vec::with_capacity(parts.len());
            for i in 0..parts.len() {
                if !is_literal[i] {
                    let raw = if i < 2 {
                        group.reread_emitted(ctx, first[i].expect("value part has a root"))
                    } else {
                        let raw = lower_expr(ctx, parts[i])?;
                        witness_plain_part(ctx, chain[i], &raw);
                        raw
                    };
                    let value = if needs_primitive[i] {
                        emit_convert_tested(ctx, &raw, "js_to_primitive_default_for_add", false)
                    } else {
                        raw
                    };
                    converted.push(Some(group.adopt_emitted(ctx, Repr::Boxed, &value, true)));
                } else {
                    if i >= 2 {
                        lower_expr(ctx, parts[i])?;
                    }
                    converted.push(None);
                }
                // A Symbol throws only after both operands of this Add have
                // been converted. Do that check after the head pair, then
                // after each later right operand and before the next one.
                // An operand that cannot be a Symbol carries no check at all;
                // any other is checked behind an inline test of its bits.
                if i == 1 {
                    for index in 0..2 {
                        if let (true, Some(root)) = (may_be_symbol[index], converted[index]) {
                            let value = group.reread_emitted(ctx, root);
                            emit_symbol_check_tested(ctx, &value);
                        }
                    }
                } else if i > 1 {
                    if let (true, Some(root)) = (may_be_symbol[i], converted[i]) {
                        let value = group.reread_emitted(ctx, root);
                        emit_symbol_check_tested(ctx, &value);
                    }
                }
            }
            let mut lowered = Vec::with_capacity(parts.len());
            for (index, root) in converted.into_iter().enumerate() {
                lowered.push(match root {
                    Some(root) => ConcatPartArg::Value(group.reread_emitted(ctx, root)),
                    None => ConcatPartArg::Literal(
                        chain_literal_part(ctx, parts[index]).expect("literal part"),
                    ),
                });
            }
            Ok(emit_chain_result(ctx, parts, &lowered))
        });
    }

    // Lower each part first (in source order); side effects must fire
    // left-to-right per JS spec. #6951: that ordering is exactly what makes
    // every earlier part a heap value in an SSA register across every later
    // part's evaluation — this is the template-literal / log-line shape, and
    // one allocating interpolation was enough to sweep the parts already
    // lowered. Parts that nothing allocating follows emit no rooting calls.
    with_operands_rooted(ctx, parts, |ctx, lowered| {
        for (of, value) in chain.iter().zip(lowered) {
            witness_plain_part(ctx, *of, value);
        }
        let args: Vec<ConcatPartArg> = parts
            .iter()
            .zip(lowered)
            .map(|(part, value)| match chain_literal_part(ctx, part) {
                Some(literal) => ConcatPartArg::Literal(literal),
                None => ConcatPartArg::Value(value.clone()),
            })
            .collect();
        Ok(emit_chain_result(ctx, parts, &args))
    })
}

/// The concatenation of `args`, the converted values of `parts`. Two inline
/// strings of at most five bytes together are joined here.
fn emit_chain_result(ctx: &mut FnCtx<'_>, parts: &[&Expr], args: &[ConcatPartArg]) -> String {
    let inline = |part: &Expr, arg: &ConcatPartArg| match (part, arg) {
        (Expr::String(text), _) => crate::expr::short_string::canonical_literal(text),
        (_, ConcatPartArg::Value(value)) if !is_number_operand(ctx, part) => Some(value.clone()),
        _ => None,
    };
    if let ([left, right], [a, b]) = (parts, args) {
        if let (Some(left), Some(right)) = (inline(left, a), inline(right, b)) {
            return crate::expr::short_string::emit_concat_pair(ctx, &left, &right, |ctx| {
                emit_string_concat_parts(ctx, args)
            });
        }
    }
    emit_string_concat_parts(ctx, args)
}

/// The operand of a `ToString`, or `part` itself.
fn converted_operand(part: &Expr) -> &Expr {
    match part {
        Expr::StringCoerce(inner) | Expr::TemplateStringCoerce(inner) => inner,
        _ => part,
    }
}

/// Whether the types say that `part` is a number or the text of one.
fn is_number_operand(ctx: &FnCtx<'_>, part: &Expr) -> bool {
    let operand = converted_operand(part);
    crate::type_analysis::is_numeric_expr(ctx, operand)
        || matches!(
            crate::type_analysis::static_type_of(ctx, operand),
            Some(HirType::Number)
        )
}

/// `"k" + value` and `value + "k"`, where the literal leaves room for the
/// digits of a small number in an inline string: such a result is made here.
/// `None`: another pair, or `value` is declared a string.
fn lower_next_to_short_literal(
    ctx: &mut FnCtx<'_>,
    [left, right]: [ChainPart<'_>; 2],
) -> Result<Option<String>> {
    let is_short = |e: &Expr| matches!(e, Expr::String(text) if text.len() <= 2);
    let (literal, part) = match (is_short(left.expr), is_short(right.expr)) {
        (true, false) => (left, right),
        (false, true) => (right, left),
        _ => return Ok(None),
    };
    let operand = converted_operand(part.expr);
    let (Expr::String(text), false) = (
        literal.expr,
        crate::type_analysis::is_declared_string_expr(ctx, operand),
    ) else {
        return Ok(None);
    };
    let Some(short) = crate::expr::short_string::canonical_literal(text) else {
        return Ok(None);
    };
    let conversion = match part.expr {
        Expr::StringCoerce(_) => Some(("js_string_coerce_box", false)),
        Expr::TemplateStringCoerce(_) => Some(("js_template_string_coerce_box", false)),
        _ if chain_part_needs_default_primitive(ctx, part) => {
            Some(("js_to_primitive_default_for_add", true))
        }
        _ => None,
    };
    let raw = lower_expr(ctx, operand)?;
    witness_plain_part(ctx, part, &raw);
    let convert = |ctx: &mut FnCtx<'_>| match conversion {
        Some((helper, throw_if_symbol)) => emit_convert_tested(ctx, &raw, helper, throw_if_symbol),
        None => raw.clone(),
    };
    let digits = |ctx: &mut FnCtx<'_>| {
        crate::expr::number_to_string_inline::emit_number_to_string_inline(ctx, &raw, |ctx| {
            Ok(convert(ctx))
        })
    };
    let value = if is_number_operand(ctx, part.expr) {
        digits(ctx)?
    } else {
        // A string pays one test for a type that is not known.
        let number_idx = ctx.new_block("cat.number");
        let other_idx = ctx.new_block("cat.other");
        let merge_idx = ctx.new_block("cat.text");
        let number_label = ctx.block_label(number_idx);
        let other_label = ctx.block_label(other_idx);
        let merge_label = ctx.block_label(merge_idx);
        let is_number = ctx.block().fcmp("ord", &raw, &raw);
        ctx.block().cond_br(&is_number, &number_label, &other_label);

        ctx.current_block = number_idx;
        let number = digits(ctx)?;
        let number_pred = ctx.block().label.clone();
        ctx.block().br(&merge_label);

        ctx.current_block = other_idx;
        let other = convert(ctx);
        let other_pred = ctx.block().label.clone();
        ctx.block().br(&merge_label);

        ctx.current_block = merge_idx;
        ctx.block()
            .phi(DOUBLE, &[(&number, &number_pred), (&other, &other_pred)])
    };
    let literal_arg = chain_literal_part(ctx, literal.expr).expect("a short literal");
    let args = [
        ConcatPartArg::Literal(literal_arg),
        ConcatPartArg::Value(value.clone()),
    ];
    let literal_first = is_short(left.expr);
    let args = if literal_first {
        args
    } else {
        let [literal, value] = args;
        [value, literal]
    };
    let [a, b] = if literal_first {
        [&short, &value]
    } else {
        [&value, &short]
    };
    let joined = crate::expr::short_string::emit_concat_pair(ctx, a, b, |ctx| {
        emit_string_concat_parts(ctx, &args)
    });
    Ok(Some(joined))
}

/// The two words of an operand: `{bits, -1}` for a value and
/// `{rodata address, byte_len | utf16_len << 32}` for a literal.
fn emit_operand_words(blk: &mut LlBlock, part: &ConcatPartArg) -> (String, String) {
    match part {
        ConcatPartArg::Value(value) => (blk.bitcast_double_to_i64(value), "-1".to_string()),
        ConcatPartArg::Literal(literal) => (
            literal_address_operand(literal),
            literal_meta_operand(literal),
        ),
    }
}

/// Concatenate converted operands. More than two go through a buffer, which is
/// hoisted to the entry block (issue #167).
pub(crate) fn emit_string_concat_parts(ctx: &mut FnCtx<'_>, parts: &[ConcatPartArg]) -> String {
    if let [left, right] = parts {
        let [(left, left_meta), (right, right_meta)] =
            [left, right].map(|part| emit_operand_words(ctx.block(), part));
        return ctx.block().call(
            DOUBLE,
            "js_string_concat_two",
            &[
                (I64, &left),
                (I64, &left_meta),
                (I64, &right),
                (I64, &right_meta),
            ],
        );
    }
    emit_operand_slots_call(ctx, "js_string_concat_parts", parts)
}

/// Call `entry` with `parts` in a buffer of operand slots.
fn emit_operand_slots_call(ctx: &mut FnCtx<'_>, entry: &str, parts: &[ConcatPartArg]) -> String {
    debug_assert!(parts.len() >= 2);
    debug_assert!(parts.len() <= CONCAT_CHAIN_MAX_PARTS);
    let n = parts.len();
    let buf_reg = ctx.func.alloca_entry_array(I64, 2 * CONCAT_CHAIN_MAX_PARTS);
    let blk = ctx.block();
    for (i, part) in parts.iter().enumerate() {
        let word = blk.gep(I64, &buf_reg, &[(I64, &(2 * i).to_string())]);
        let meta = blk.gep(I64, &buf_reg, &[(I64, &(2 * i + 1).to_string())]);
        let (part_word, part_meta) = emit_operand_words(blk, part);
        blk.store(I64, &part_word, &word);
        blk.store(I64, &part_meta, &meta);
    }
    let base_i64 = blk.next_reg();
    blk.emit_raw(format!("{} = ptrtoint ptr {} to i64", base_i64, buf_reg));
    blk.call(DOUBLE, entry, &[(I64, &base_i64), (I32, &n.to_string())])
}
