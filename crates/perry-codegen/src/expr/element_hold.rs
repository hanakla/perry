//! A loop's element and `length` reads of an array of tuples nothing proves,
//! with one test of the receiver for the whole loop.
//!
//! `for (…; i < o.length; …) { const p = o[i]; t += p[0] + p[1]; }` over an
//! `any` value tests `o` at every read: pointer tag, heap band, header kind,
//! forwarding. None of them changes while no call runs. So the loop's
//! preheader gives `o` two function-local slots, the live array's address and
//! a valid byte, and a read is
//!
//! - **held**: the byte is set: the address is that of an ordinary,
//!   unforwarded Array;
//! - **retest**: the byte is clear: the binding's box takes the test, which
//!   on success fills the slots and goes on as held;
//! - **miss**: any other receiver, and a key outside the dense prefix: the
//!   site's ordinary lowering.
//!
//! `LlBlock` clears the byte in front of every call that may collect or write
//! (`push_byte_access_dirty_slot`), so an address never outlives a
//! collection, a growth or user code. The prefix, the length and the
//! capacity are loaded again at every read, because inline stores change them
//! without a call.
//!
//! A receiver that is no Array pays for the test at every read. So only a
//! binding whose element an element tree (`element_tree.rs`) reads as an array
//! is held: such an element is a tuple, and what holds tuples is an Array. A
//! loop that merely indexes a value, which may be a typed array, a String or a
//! record, keeps the ordinary lowering.

use std::collections::{HashMap, HashSet};

use perry_hir::types::Type;
use perry_hir::{Expr, Stmt};

use super::index_get::{descriptor_read, guarded_array};
use super::{element_tree, FnCtx};
use crate::types::{DOUBLE, I1, I32, I64, I8};

#[derive(Clone)]
struct Hold {
    valid: String,
    handle: String,
}

/// The holds of the loops being lowered, by receiver binding.
#[derive(Default)]
pub(crate) struct ElementHolds {
    by_local: HashMap<u32, Hold>,
}

/// The bindings one loop holds; [`release`] ends them.
pub(crate) struct Installed(Vec<u32>);

/// Collects each `o` of `s` and its nested statements that `const p = o[i]`
/// reads for a `p` in `tuples`.
fn tuple_sources(s: &Stmt, tuples: &HashSet<u32>, out: &mut Vec<u32>) {
    if let Stmt::Let {
        id,
        init: Some(Expr::IndexGet { object, index, .. }),
        ..
    } = s
    {
        if let (Expr::LocalGet(source), true) = (object.as_ref(), key_is_plain(index)) {
            if tuples.contains(id) && !out.contains(source) {
                out.push(*source);
            }
        }
    }
    perry_hir::walker::stmt_for_each_child(s, &mut |child| tuple_sources(child, tuples, out));
}

/// Evaluating the key runs no code, so the receiver's box, which is evaluated
/// first, is still the binding's value at the read.
fn key_is_plain(index: &Expr) -> bool {
    matches!(
        index,
        Expr::LocalGet(_) | Expr::Integer(_) | Expr::Number(_)
    )
}

fn holdable(ctx: &FnCtx<'_>, id: u32, written: &HashSet<u32>) -> bool {
    !written.contains(&id)
        && !ctx.boxed_vars.contains(&id)
        && !ctx.element_holds.by_local.contains_key(&id)
        && is_unproven_array_binding(ctx, id)
        && matches!(
            crate::type_analysis::static_type_of(ctx, &Expr::LocalGet(id)),
            None | Some(Type::Any) | Some(Type::Unknown)
        )
}

/// `id` names a value in ordinary storage that no earlier tier of the element
/// read claims: those read without a test, or not from an Array.
pub(super) fn is_unproven_array_binding(ctx: &FnCtx<'_>, id: u32) -> bool {
    let object = Expr::LocalGet(id);
    !ctx.pod_records.contains_key(&id)
        && !ctx.pod_views.contains_key(&id)
        && !ctx.scalar_replaced.contains_key(&id)
        && !ctx.scalar_replaced_arrays.contains_key(&id)
        && !ctx.array_row_aliases.contains_key(&id)
        && !ctx.flat_const_arrays.contains_key(&id)
        && !ctx.elided_arguments.contains_key(&id)
        && !ctx.module_global_transfers.contains_key(&id)
        && !ctx.array_stack_records.contains_key(&id)
        && !ctx.receiver_descriptors.contains(id)
        && !super::index_get::arguments_rep::picked(ctx, &object)
        && !super::index_get::proven_array::receiver_is_proven_array(ctx, &object)
        && !crate::type_analysis::is_typed_array_expr(ctx, &object)
        && !crate::type_analysis::is_string_expr(ctx, &object)
}

/// Observing builds keep every read's own test.
pub(super) fn enabled() -> bool {
    !super::typed_feedback_emission_enabled() && !crate::verify_facts::enabled()
}

/// At a loop's preheader: a hold for each binding whose elements the loop
/// reads as tuples and which it never writes.
pub(crate) fn install(ctx: &mut FnCtx<'_>, body: &[Stmt], controls: &[&Expr]) -> Installed {
    let mut ids = Vec::new();
    if enabled() {
        let mut tuples = HashSet::new();
        for stmt in body {
            perry_hir::walker::stmt_any_expr(stmt, &mut |e| {
                element_tree::shared_receivers(e, &mut tuples);
                false
            });
        }
        if !tuples.is_empty() {
            for stmt in body {
                tuple_sources(stmt, &tuples, &mut ids);
            }
        }
    }
    if ids.is_empty() {
        return Installed(ids);
    }
    let mut written = HashSet::new();
    descriptor_read::loop_writes(body, controls, &mut written);
    ids.retain(|&id| holdable(ctx, id, &written));
    for &id in &ids {
        let valid = ctx.func.alloca_entry(I8);
        let handle = ctx.func.alloca_entry(I64);
        // A resumed activation enters the function without its preheader.
        ctx.func.entry_allocas_push_store(I8, "0", &valid);
        ctx.block().store(I8, "0", &valid);
        let calls = ctx.func.reg_counter();
        calls.push_byte_access_dirty_slot(valid.clone());
        ctx.element_holds
            .by_local
            .insert(id, Hold { valid, handle });
    }
    Installed(ids)
}

pub(crate) fn release(ctx: &mut FnCtx<'_>, installed: Installed) {
    for id in installed.0 {
        if let Some(hold) = ctx.element_holds.by_local.remove(&id) {
            let calls = ctx.func.reg_counter();
            calls.pop_byte_access_dirty_slot(&hold.valid);
        }
    }
}

/// The address of the ordinary, unforwarded Array that `id`'s value `boxed`
/// names, in the (new) current block; any other value branches to `miss`.
/// A held binding whose byte is set takes no test.
pub(super) fn live_array(ctx: &mut FnCtx<'_>, id: u32, boxed: &str, miss: &str) -> String {
    let hold = ctx.element_holds.by_local.get(&id).cloned();
    let deref_idx = ctx.new_block("ehold.deref");
    let live_idx = ctx.new_block("ehold.live");
    let (deref_l, live_l) = (ctx.block_label(deref_idx), ctx.block_label(live_idx));
    if let Some(hold) = &hold {
        let test_idx = ctx.new_block("ehold.retest");
        let test_l = ctx.block_label(test_idx);
        let blk = ctx.block();
        let byte = blk.load(I8, &hold.valid);
        let valid = blk.icmp_ne(I8, &byte, "0");
        blk.cond_br(&valid, &live_l, &test_l);
        ctx.current_block = test_idx;
    }
    let blk = ctx.block();
    let bits = blk.bitcast_double_to_i64(boxed);
    let offset = blk.sub(I64, &bits, guarded_array::HEAP_POINTER_BAND_BASE_I64);
    let heap = blk.icmp_ult(I64, &offset, guarded_array::HEAP_POINTER_BAND_SPAN_I64);
    blk.cond_br(&heap, &deref_l, miss);
    ctx.current_block = deref_idx;
    let handle = guarded_array::emit_band_handle(ctx, &bits);
    let live = guarded_array::emit_array_guard_word_live(ctx.block(), &handle);
    let Some(hold) = hold else {
        ctx.block().cond_br(&live, &live_l, miss);
        ctx.current_block = live_idx;
        return handle;
    };
    let fill_idx = ctx.new_block("ehold.fill");
    let fill_l = ctx.block_label(fill_idx);
    ctx.block().cond_br(&live, &fill_l, miss);
    ctx.current_block = fill_idx;
    let blk = ctx.block();
    blk.store(I64, &handle, &hold.handle);
    blk.store(I8, "1", &hold.valid);
    blk.br(&live_l);
    ctx.current_block = live_idx;
    ctx.block().load(I64, &hold.handle)
}

fn held(ctx: &FnCtx<'_>, object: &Expr) -> Option<u32> {
    let Expr::LocalGet(id) = object else {
        return None;
    };
    ctx.element_holds.by_local.contains_key(id).then_some(*id)
}

/// `fast` over the live array, else `miss`; both yield the read's value.
fn split(
    ctx: &mut FnCtx<'_>,
    id: u32,
    boxed: &str,
    fast: impl FnOnce(&mut FnCtx<'_>, &str, &str) -> String,
    miss: impl FnOnce(&mut FnCtx<'_>) -> anyhow::Result<String>,
) -> anyhow::Result<String> {
    let miss_idx = ctx.new_cold_block("ehold.miss");
    let merge_idx = ctx.new_block("ehold.merge");
    let (miss_l, merge_l) = (ctx.block_label(miss_idx), ctx.block_label(merge_idx));
    let handle = live_array(ctx, id, boxed, &miss_l);
    let fast_value = fast(ctx, &handle, &miss_l);
    let fast_end = ctx.block().label.clone();
    ctx.block().br(&merge_l);
    ctx.current_block = miss_idx;
    let miss_value = miss(ctx)?;
    let miss_end = ctx.block().label.clone();
    ctx.block().br(&merge_l);
    ctx.current_block = merge_idx;
    Ok(ctx.block().phi(
        DOUBLE,
        &[(&fast_value, &fast_end), (&miss_value, &miss_end)],
    ))
}

/// The key as an `i32` that names the same element, or a branch to `miss`.
/// A negative one lies outside every prefix.
fn key_i32(ctx: &mut FnCtx<'_>, index: &Expr, key: &str, miss: &str) -> String {
    if let Expr::LocalGet(id) = index {
        if let Some(slot) = ctx.i32_counter_slots.get(id).cloned() {
            return ctx.block().load(I32, &slot);
        }
    }
    let next_idx = ctx.new_block("ehold.key");
    let next_l = ctx.block_label(next_idx);
    let blk = ctx.block();
    let nonneg = blk.fcmp("oge", key, "0.0");
    let below = blk.fcmp("olt", key, "2147483648.0");
    let in_range = blk.and(I1, &nonneg, &below);
    let safe = blk.select(I1, &in_range, DOUBLE, key, "0.0");
    let i = blk.fptosi(DOUBLE, &safe, I32);
    let back = blk.sitofp(I32, &i, DOUBLE);
    let exact = blk.fcmp("oeq", &back, key);
    blk.cond_br(&exact, &next_l, miss);
    ctx.current_block = next_idx;
    i
}

/// `object[index]` over the operands' lowered values: `generic` unless a loop
/// holds `object`.
pub(super) fn lower_read(
    ctx: &mut FnCtx<'_>,
    object: &Expr,
    index: &Expr,
    boxed: &str,
    key: &str,
    generic: impl FnOnce(&mut FnCtx<'_>) -> String,
) -> anyhow::Result<String> {
    let Some(id) = held(ctx, object).filter(|_| key_is_plain(index)) else {
        return Ok(generic(ctx));
    };
    split(
        ctx,
        id,
        boxed,
        |ctx, handle, miss| {
            let i = key_i32(ctx, index, key, miss);
            let hit_idx = ctx.new_block("ehold.hit");
            let hit_l = ctx.block_label(hit_idx);
            guarded_array::emit_in_prefix_test(ctx.block(), handle, &i, &hit_l, miss);
            ctx.current_block = hit_idx;
            super::store_census::bump(ctx, super::store_census::ELEM_READ_PREFIX);
            let bits = guarded_array::emit_prefix_element_bits(ctx.block(), handle, &i);
            ctx.block().bitcast_i64_to_double(&bits)
        },
        |ctx| Ok(generic(ctx)),
    )
}

/// `object.length` when a loop holds `object`; the miss is `generic`.
pub(super) fn try_lower_length(
    ctx: &mut FnCtx<'_>,
    object: &Expr,
    generic: impl FnOnce(&mut FnCtx<'_>) -> anyhow::Result<String>,
) -> anyhow::Result<Option<String>> {
    let Some(id) = held(ctx, object) else {
        return Ok(None);
    };
    let boxed = super::lower_expr(ctx, object)?;
    split(
        ctx,
        id,
        &boxed,
        |ctx, handle, _| {
            let blk = ctx.block();
            let ptr = blk.inttoptr(I64, handle);
            let length = blk.load(I32, &ptr);
            blk.uitofp(I32, &length, DOUBLE)
        },
        generic,
    )
    .map(Some)
}
