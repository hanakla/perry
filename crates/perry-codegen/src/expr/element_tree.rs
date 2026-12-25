//! `t + (p[0] + p[1] + p[2])`: arithmetic over constant elements of arrays
//! nothing proves, with one test of each array.
//!
//! Read by read, every `p[k]` tests `p` again, and `(p[0] + p[1]) + p[2]`
//! cannot share the operands' Number test either: the first `+` may run a
//! `valueOf` that changes `p[2]`, so the third read has to wait for it
//! (`binary::add_tree_evaluates_before_it_converts`). Both reasons vanish
//! when every operand is a Number, and one test of the result finds that out:
//!
//! ```text
//! each array: ordinary, unforwarded, largest index below its dense prefix
//!   -> load the operands, compute the tree as native f64 arithmetic
//! result not NaN -> every operand was a Number, and this is the value
//! otherwise      -> the whole tree by its ordinary lowering, from the start,
//!                   and so at once every later time in this activation
//! ```
//!
//! As an f64, every value that is not a Number is a NaN, and `+ - * /` return
//! NaN for a NaN operand. A tree whose value really is NaN also takes the
//! ordinary arm.
//!
//! Strings, typed arrays and a sum that stays NaN fail the test every time, and
//! would pay for both arms. So the first failure sets a function-local byte
//! that sends the tree straight to the ordinary arm. That arm is no cold block:
//! after the first failure it is all that such a loop runs.
//!
//! The hot arm reads own data slots and locals, so it runs no code and
//! allocates nothing: reading `p[2]` early cannot be observed. The ordinary arm
//! takes over no value from it, so a hole, a getter, a Proxy, a String or an
//! object with `valueOf` is met in source order, exactly once.

use std::collections::HashSet;

use anyhow::Result;
use perry_hir::{BinaryOp, Expr};

use super::index_get::guarded_array;
use super::{element_hold, lower_expr, FnCtx};
use crate::types::{DOUBLE, I8};

/// A larger tree keeps its ordinary lowering, so that one expression does not
/// hold a register for each of its operands.
const MAX_LEAVES: usize = 16;

fn operands(e: &Expr) -> Option<(BinaryOp, &Expr, &Expr)> {
    match e {
        Expr::Binary {
            op: op @ (BinaryOp::Add | BinaryOp::Sub | BinaryOp::Mul | BinaryOp::Div),
            left,
            right,
            ..
        } => Some((*op, left, right)),
        _ => None,
    }
}

/// The receiver and the index of `p[k]`.
fn constant_read(e: &Expr) -> Option<(u32, u32)> {
    let Expr::IndexGet { object, index, .. } = e else {
        return None;
    };
    let (Expr::LocalGet(id), Expr::Integer(k)) = (object.as_ref(), index.as_ref()) else {
        return None;
    };
    Some((*id, u32::try_from(*k).ok().filter(|k| *k < 1 << 16)?))
}

/// Collects the leaves in evaluation order; `false` when one of them is not a
/// literal, a local or a constant element read of a local.
fn collect<'a>(e: &'a Expr, leaves: &mut Vec<&'a Expr>) -> bool {
    if let Some((_, left, right)) = operands(e) {
        return collect(left, leaves) && collect(right, leaves);
    }
    leaves.push(e);
    let plain = matches!(e, Expr::Integer(_) | Expr::Number(_) | Expr::LocalGet(_))
        || constant_read(e).is_some();
    plain && leaves.len() <= MAX_LEAVES
}

/// The receivers of the constant reads, each with its largest index, if one of
/// them is read at least twice.
fn receivers(leaves: &[&Expr]) -> Option<Vec<(u32, u32)>> {
    let mut arrays: Vec<(u32, u32)> = Vec::new();
    let mut shared = false;
    for (id, k) in leaves.iter().filter_map(|leaf| constant_read(leaf)) {
        match arrays.iter_mut().find(|(array, _)| *array == id) {
            Some((_, max)) => {
                *max = k.max(*max);
                shared = true;
            }
            None => arrays.push((id, k)),
        }
    }
    shared.then_some(arrays)
}

/// Collects the receivers of the trees in `e` that have the form
/// [`try_lower`] takes. A closure's body belongs to another function.
pub(super) fn shared_receivers(e: &Expr, out: &mut HashSet<u32>) {
    if matches!(e, Expr::Closure { .. }) {
        return;
    }
    let mut leaves = Vec::new();
    if operands(e).is_some() && collect(e, &mut leaves) {
        out.extend(receivers(&leaves).into_iter().flatten().map(|(id, _)| id));
    }
    perry_hir::walker::walk_expr_children(e, &mut |child| shared_receivers(child, out));
}

/// The locals of `leaf` live in ordinary storage, and no earlier tier reads it.
fn is_unproven(ctx: &FnCtx<'_>, leaf: &Expr) -> bool {
    let plain = |id: &u32| {
        (ctx.locals.contains_key(id) || ctx.module_globals.contains_key(id))
            && !ctx.boxed_vars.contains(id)
            && !ctx.closure_captures.contains_key(id)
            && element_hold::is_unproven_array_binding(ctx, *id)
    };
    match leaf {
        Expr::LocalGet(id) => plain(id),
        _ => constant_read(leaf).is_none_or(|(id, _)| plain(&id) && !read_is_proven(ctx, leaf)),
    }
}

/// An earlier tier of the element read serves `e` without testing its array.
fn read_is_proven(ctx: &FnCtx<'_>, e: &Expr) -> bool {
    let Expr::IndexGet {
        object,
        index,
        element_offset,
        ..
    } = e
    else {
        return false;
    };
    let constant =
        matches!(object.as_ref(), Expr::LocalGet(id) if ctx.wpfacts.const_arrays.contains_key(id));
    let windowed = matches!(object.as_ref(), Expr::LocalGet(id)
        if super::masked_window_fact_for_index(ctx, *id, index).is_some());
    constant
        || windowed
        || super::rest_elems::read_floor(ctx, e).is_some()
        || super::index_get::proven_array::proven_array_at(ctx, object, *element_offset)
        || super::ta_element_read::applies(ctx, object, index, *element_offset)
}

fn rebuild(ctx: &mut FnCtx<'_>, e: &Expr, values: &mut std::vec::IntoIter<String>) -> String {
    let Some((op, left, right)) = operands(e) else {
        return values.next().expect("one value per leaf");
    };
    let l = rebuild(ctx, left, values);
    let r = rebuild(ctx, right, values);
    let blk = ctx.block();
    match op {
        BinaryOp::Add => blk.fadd(&l, &r),
        BinaryOp::Sub => blk.fsub(&l, &r),
        BinaryOp::Mul => blk.fmul(&l, &r),
        _ => blk.fdiv(&l, &r),
    }
}

/// Lowers `e` with the shared test, if it reads one array at least twice.
pub(super) fn try_lower(ctx: &mut FnCtx<'_>, e: &Expr) -> Result<Option<String>> {
    if ctx.in_ordinary_element_tree || operands(e).is_none() || !element_hold::enabled() {
        return Ok(None);
    }
    let mut leaves = Vec::new();
    if !collect(e, &mut leaves) || !leaves.iter().all(|leaf| is_unproven(ctx, leaf)) {
        return Ok(None);
    }
    let Some(arrays) = receivers(&leaves) else {
        return Ok(None);
    };
    let concatenates = |leaf: &&Expr| crate::type_analysis::is_declared_string_expr(ctx, leaf);
    if leaves.iter().any(concatenates) {
        return Ok(None);
    }

    let test_idx = ctx.new_block("etree.test");
    let failed_idx = ctx.new_cold_block("etree.failed");
    let ordinary_idx = ctx.new_block("etree.ordinary");
    let merge_idx = ctx.new_block("etree.merge");
    let (test_l, failed_l) = (ctx.block_label(test_idx), ctx.block_label(failed_idx));
    let (ordinary_l, merge_l) = (ctx.block_label(ordinary_idx), ctx.block_label(merge_idx));
    let failed = ctx.func.alloca_entry(I8);
    ctx.func.entry_allocas_push_store(I8, "0", &failed);
    // The boxes and the other operands first: no address is live yet.
    let mut boxes = Vec::with_capacity(arrays.len());
    for (id, _) in &arrays {
        boxes.push(lower_expr(ctx, &Expr::LocalGet(*id))?);
    }
    let mut others = Vec::new();
    for leaf in leaves.iter().filter(|leaf| constant_read(leaf).is_none()) {
        others.push(lower_expr(ctx, leaf)?);
    }
    let mut others = others.into_iter();
    let blk = ctx.block();
    let byte = blk.load(I8, &failed);
    let untested = blk.icmp_eq(I8, &byte, "0");
    blk.cond_br(&untested, &test_l, &ordinary_l);

    ctx.current_block = test_idx;
    let mut handles = Vec::with_capacity(arrays.len());
    for ((id, max), boxed) in arrays.into_iter().zip(boxes) {
        let handle = element_hold::live_array(ctx, id, &boxed, &failed_l);
        let hit_idx = ctx.new_block("etree.prefix");
        let hit_l = ctx.block_label(hit_idx);
        let max = max.to_string();
        guarded_array::emit_in_prefix_test(ctx.block(), &handle, &max, &hit_l, &failed_l);
        ctx.current_block = hit_idx;
        handles.push((id, handle));
    }
    let mut values = Vec::with_capacity(leaves.len());
    for leaf in &leaves {
        values.push(match constant_read(leaf) {
            Some((id, k)) => {
                super::store_census::bump(ctx, super::store_census::ELEM_READ_PREFIX);
                let (_, handle) = handles.iter().find(|(array, _)| *array == id).unwrap();
                let blk = ctx.block();
                let bits = guarded_array::emit_prefix_element_bits(blk, handle, &k.to_string());
                blk.bitcast_i64_to_double(&bits)
            }
            None => others.next().expect("one value per other operand"),
        });
    }
    let fast_value = rebuild(ctx, e, &mut values.into_iter());
    let fast_end = ctx.block().label.clone();
    let numbers = ctx.block().fcmp("ord", &fast_value, "0.0");
    ctx.block().cond_br(&numbers, &merge_l, &failed_l);

    ctx.current_block = failed_idx;
    ctx.block().store(I8, "1", &failed);
    ctx.block().br(&ordinary_l);

    ctx.current_block = ordinary_idx;
    ctx.in_ordinary_element_tree = true;
    let ordinary_value = lower_expr(ctx, e);
    ctx.in_ordinary_element_tree = false;
    let ordinary_value = ordinary_value?;
    let ordinary_end = ctx.block().label.clone();
    ctx.block().br(&merge_l);

    ctx.current_block = merge_idx;
    Ok(Some(ctx.block().phi(
        DOUBLE,
        &[(&fast_value, &fast_end), (&ordinary_value, &ordinary_end)],
    )))
}
