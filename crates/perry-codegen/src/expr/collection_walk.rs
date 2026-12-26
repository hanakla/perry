//! The inline steps of the `for…of` index walk over a `Map` or a `Set`
//! (perry-hir's `map_set_delete_safe_for_of`).
//!
//! The loop's test advances the cursor and reads the entry it names; the
//! bindings at the head of the body take that entry, and any other read of it
//! loads its slot again. Test and read admit the receiver on the facts the
//! runtime's own resolver establishes: a NaN-boxed heap pointer above the
//! handle band whose header has the collection's GC type and is not forwarded.
//! The header and the buffer are re-read at every step, because the body may
//! grow, squeeze or clear the collection and a garbage collection may move it.
//! Any other receiver (a subclass instance, a plain object) and any state the
//! inline step does not answer (a tombstone, a squeeze since the last step, the
//! end of the extent) takes the runtime helper.

use anyhow::Result;
use perry_hir::{CompareOp, Expr, Stmt};

use super::{unbox_to_i64, FnCtx};
use crate::nanbox::{double_literal, POINTER_TAG_TOP16_I64, TAG_HOLE_I64, TAG_UNDEFINED};
use crate::rooting;
use crate::stmt::region_loop::nothing_collects_since;
use crate::types::{DOUBLE, I1, I32, I64, I8};

/// What the walk reads of a collection's header.
///
/// `perry-codegen` does not depend on `perry-runtime`, so nothing binds these
/// literals to the structs they describe; `layout_tests` compares them with the
/// runtime's `offset_of!` assertions.
pub(crate) struct CollectionLayout {
    stem: &'static str,
    gc_type: &'static str,
    /// Raw extent: a live raw index is always below it.
    used: &'static str,
    epoch: &'static str,
    /// log2 of the bytes per entry.
    entry_shift: &'static str,
    next_fn: &'static str,
    epoch_fn: &'static str,
    key_fn: &'static str,
    /// `None`: an entry has no second slot.
    value_fn: Option<&'static str>,
}

const GC_TYPE_MAP: &str = "8";
const GC_TYPE_SET: &str = "12";
const GC_FLAG_FORWARDED: &str = "128";

/// Offset of the entry buffer pointer in both headers.
const BUFFER_OFFSET: &str = "8";

pub(crate) const MAP: CollectionLayout = CollectionLayout {
    stem: "map",
    gc_type: GC_TYPE_MAP,
    used: "32",
    epoch: "36",
    entry_shift: "4",
    next_fn: "js_map_cursor_next",
    epoch_fn: "js_map_compaction_epoch",
    key_fn: "js_map_entry_key_raw_at",
    value_fn: Some("js_map_entry_value_raw_at"),
};

pub(crate) const SET: CollectionLayout = CollectionLayout {
    stem: "set",
    gc_type: GC_TYPE_SET,
    used: "24",
    epoch: "28",
    entry_shift: "3",
    next_fn: "js_set_cursor_next",
    epoch_fn: "js_set_compaction_epoch",
    key_fn: "js_set_value_raw_at",
    value_fn: None,
};

/// Branch to a fresh block, which becomes current, when `boxed` is a live
/// collection of `layout`'s kind, else to `slow`. Returns the receiver's
/// address.
fn admit_receiver(
    ctx: &mut FnCtx<'_>,
    layout: &CollectionLayout,
    boxed: &str,
    step: &str,
    slow: &str,
) -> String {
    let head = ctx.new_block(&format!("{}_{step}.head", layout.stem));
    let live = ctx.new_block(&format!("{}_{step}.live", layout.stem));
    let head_label = ctx.block_label(head);
    let live_label = ctx.block_label(live);

    let blk = ctx.block();
    let handle = unbox_to_i64(blk, boxed);
    let bits = blk.bitcast_double_to_i64(boxed);
    let top16 = blk.lshr(I64, &bits, "48");
    let is_pointer = blk.icmp_eq(I64, &top16, POINTER_TAG_TOP16_I64);
    let above_band = blk.icmp_ugt(
        I64,
        &handle,
        crate::expr::receiver_range::HANDLE_BAND_TOP_LITERAL,
    );
    // The header offsets are LP64; on ILP32 every step takes the helper and
    // LLVM drops the inline path (#11378).
    let plausible = if crate::codegen::helpers::ilp32_target() {
        "false".to_string()
    } else {
        blk.and(I1, &is_pointer, &above_band)
    };
    blk.cond_br(&plausible, &head_label, slow);

    ctx.current_block = head;
    let blk = ctx.block();
    let type_addr = blk.sub(I64, &handle, "8");
    let type_ptr = blk.inttoptr(I64, &type_addr);
    let obj_type = blk.load(I8, &type_ptr);
    let is_kind = blk.icmp_eq(I8, &obj_type, layout.gc_type);
    let flags_addr = blk.sub(I64, &handle, "7");
    let flags_ptr = blk.inttoptr(I64, &flags_addr);
    let gc_flags = blk.load(I8, &flags_ptr);
    let forwarded = blk.and(I8, &gc_flags, GC_FLAG_FORWARDED);
    let in_place = blk.icmp_eq(I8, &forwarded, "0");
    let admitted = blk.and(I1, &is_kind, &in_place);
    blk.cond_br(&admitted, &live_label, slow);
    ctx.current_block = live;
    handle
}

fn load_header_u32(ctx: &mut FnCtx<'_>, handle: &str, offset: &str) -> String {
    let blk = ctx.block();
    let addr = blk.add(I64, handle, offset);
    let ptr = blk.inttoptr(I64, &addr);
    blk.load(I32, &ptr)
}

/// The address of raw entry `index`; `index` must be below `used`.
fn entry_addr(ctx: &mut FnCtx<'_>, layout: &CollectionLayout, handle: &str, index: &str) -> String {
    let blk = ctx.block();
    let buffer_addr = blk.add(I64, handle, BUFFER_OFFSET);
    let buffer_ptr = blk.inttoptr(I64, &buffer_addr);
    let buffer = blk.load(I64, &buffer_ptr);
    let index = blk.zext(I32, index, I64);
    let offset = blk.shl(I64, &index, layout.entry_shift);
    blk.add(I64, &buffer, &offset)
}

/// `MapEntryKeyAt` / `MapEntryValueAt` / `SetValueAt`: the entry at a raw index
/// the cursor yielded. The cursor stepped over the holes, so the read is
/// bounded by the raw extent and needs no hole check; for the same reason the
/// fallback is the raw accessor, which never compacts, and not the live-index
/// one the array-like `map[i]` reads use.
pub(crate) fn lower_entry_read(
    ctx: &mut FnCtx<'_>,
    layout: &CollectionLayout,
    collection: &Expr,
    index: &Expr,
    value_slot: bool,
) -> Result<String> {
    if let Some(read) = take_walk_entry(ctx, collection, index, value_slot) {
        return Ok(read);
    }
    let runtime_fn = match layout.value_fn {
        Some(value_fn) if value_slot => value_fn,
        _ => layout.key_fn,
    };
    rooting::with_operands_rooted(ctx, &[collection, index], |ctx, vals| {
        let step = if value_slot {
            "entry_value"
        } else {
            "entry_key"
        };
        let fast = ctx.new_block(&format!("{}_{step}.fast", layout.stem));
        let slow = ctx.new_cold_block(&format!("{}_{step}.slow", layout.stem));
        let merge = ctx.new_block(&format!("{}_{step}.merge", layout.stem));
        let fast_label = ctx.block_label(fast);
        let slow_label = ctx.block_label(slow);
        let merge_label = ctx.block_label(merge);

        let index = ctx.block().fptosi(DOUBLE, &vals[1], I32);
        let handle = admit_receiver(ctx, layout, &vals[0], step, &slow_label);
        let used = load_header_u32(ctx, &handle, layout.used);
        let blk = ctx.block();
        let in_range = blk.icmp_ult(I32, &index, &used);
        blk.cond_br(&in_range, &fast_label, &slow_label);

        ctx.current_block = fast;
        let entry = entry_addr(ctx, layout, &handle, &index);
        let blk = ctx.block();
        let slot = if value_slot {
            blk.add(I64, &entry, "8")
        } else {
            entry
        };
        let slot_ptr = blk.inttoptr(I64, &slot);
        let fast_value = blk.load(DOUBLE, &slot_ptr);
        let fast_pred = blk.label.clone();
        blk.br(&merge_label);

        ctx.current_block = slow;
        let blk = ctx.block();
        let handle = unbox_to_i64(blk, &vals[0]);
        let slow_value = blk.call(DOUBLE, runtime_fn, &[(I64, &handle), (I32, &index)]);
        let slow_pred = blk.label.clone();
        blk.br(&merge_label);

        ctx.current_block = merge;
        Ok(ctx.block().phi(
            DOUBLE,
            &[(&fast_value, &fast_pred), (&slow_value, &slow_pred)],
        ))
    })
}

/// The entry a walk's test read, as SSA values. They are current until the next
/// point that may collect.
pub(crate) struct WalkEntry {
    collection: u32,
    cursor: u32,
    key: String,
    value: String,
    /// The first block of the body. Nothing between the test's reads and its
    /// start may collect.
    body_block: usize,
    /// How many of the body's leading reads may still take the entry
    /// ([`head_reads`]).
    reads: usize,
}

/// The entry slot a read of `collection` at `cursor` names, if `ctx` holds it
/// and nothing emitted since the start of the body may collect.
fn take_walk_entry(
    ctx: &mut FnCtx<'_>,
    collection: &Expr,
    index: &Expr,
    value_slot: bool,
) -> Option<String> {
    let mut entry = ctx.walk_entry.take_if(|entry| {
        matches!((collection, index), (Expr::LocalGet(c), Expr::LocalGet(i))
            if *c == entry.collection && *i == entry.cursor)
    })?;
    if !nothing_collects_since(ctx, entry.body_block, 0) {
        return None;
    }
    let read = if value_slot {
        entry.value.clone()
    } else {
        entry.key.clone()
    };
    entry.reads -= 1;
    if entry.reads > 0 {
        ctx.walk_entry = Some(entry);
    }
    Some(read)
}

/// The locals of one walk: the cursor control `map_set_delete_safe_for_of`
/// builds.
struct Step<'a> {
    layout: &'static CollectionLayout,
    collection: &'a Expr,
    collection_id: u32,
    cursor: u32,
    epoch: u32,
    next: u32,
}

/// `nx = cursor_next(c, idx, ep), ep = epoch(c), idx = nx, nx >= 0`
fn match_step(condition: &Expr) -> Option<Step<'_>> {
    fn helper_call(e: &Expr) -> Option<(&str, &[Expr])> {
        let Expr::Call { callee, args, .. } = e else {
            return None;
        };
        match callee.as_ref() {
            Expr::ExternFuncRef { name, .. } => Some((name, args)),
            _ => None,
        }
    }
    let Expr::Sequence(steps) = condition else {
        return None;
    };
    let [Expr::LocalSet(next, advance), Expr::LocalSet(epoch, sync), Expr::LocalSet(cursor, moved), Expr::Compare {
        op: CompareOp::Ge,
        left,
        right,
        ..
    }] = steps.as_slice()
    else {
        return None;
    };
    let (next_fn, [collection @ Expr::LocalGet(id), Expr::LocalGet(c), Expr::LocalGet(e)]) =
        helper_call(advance)?
    else {
        return None;
    };
    let (epoch_fn, [Expr::LocalGet(synced)]) = helper_call(sync)? else {
        return None;
    };
    let layout = [&MAP, &SET]
        .into_iter()
        .find(|l| l.next_fn == next_fn && l.epoch_fn == epoch_fn)?;
    let same = c == cursor
        && e == epoch
        && synced == id
        && matches!(moved.as_ref(), Expr::LocalGet(n) if n == next)
        && matches!(left.as_ref(), Expr::LocalGet(n) if n == next)
        && matches!(right.as_ref(), Expr::Number(zero) if *zero == 0.0);
    same.then_some(Step {
        layout,
        collection,
        collection_id: *id,
        cursor: *cursor,
        epoch: *epoch,
        next: *next,
    })
}

/// The stack slot of `id`, when a store to it is the whole write.
fn plain_slot(ctx: &FnCtx<'_>, id: u32) -> Option<String> {
    let plain = !ctx.closure_captures.contains_key(&id)
        && !ctx.boxed_vars.contains(&id)
        && !ctx.module_globals.contains_key(&id)
        && !ctx.i32_counter_slots.contains_key(&id);
    plain.then(|| ctx.locals.get(&id).cloned()).flatten()
}

/// How many statements at the head of `body` bind a slot of the entry. These
/// run once per step, before any loop of the body: in such a loop, code that is
/// emitted after a read may collect before the read runs again. Whether the code
/// before a read may collect is for [`take_walk_entry`] to check.
fn head_reads(step: &Step<'_>, body: &[Stmt]) -> usize {
    let is_entry = |c: &Expr, i: &Expr| {
        matches!((c, i), (Expr::LocalGet(c), Expr::LocalGet(i))
            if *c == step.collection_id && *i == step.cursor)
    };
    let mut reads = 0;
    for stmt in body {
        let Stmt::Let {
            init: Some(init), ..
        } = stmt
        else {
            break;
        };
        let reads_entry = match init {
            Expr::MapEntryKeyAt { map, idx } | Expr::MapEntryValueAt { map, idx } => {
                is_entry(map, idx)
            }
            Expr::SetValueAt { set, idx } => is_entry(set, idx),
            _ => false,
        };
        if !reads_entry {
            break;
        }
        reads += 1;
    }
    reads
}

/// The test of a walk: advance the cursor to the next live entry, read the
/// entry, and answer whether there is one. The loop then enters `body_block`.
/// `None`: `condition` is not a walk's test over plain locals.
///
/// Inline, the cursor names the answer already: nothing was squeezed since the
/// last step, and the entry it names exists and is live. The cursor and the
/// epoch then keep their values. That entry is the next one, because every raw
/// index below the collection's first live entry holds a hole.
pub(crate) fn try_lower_step_test(
    ctx: &mut FnCtx<'_>,
    condition: &Expr,
    body: &[Stmt],
    body_block: usize,
) -> Result<Option<String>> {
    let Some(step) = match_step(condition) else {
        return Ok(None);
    };
    let (Some(cursor_slot), Some(epoch_slot), Some(_)) = (
        plain_slot(ctx, step.cursor),
        plain_slot(ctx, step.epoch),
        plain_slot(ctx, step.next),
    ) else {
        return Ok(None);
    };
    let reads = head_reads(&step, body);
    let layout = step.layout;
    let undefined = double_literal(f64::from_bits(TAG_UNDEFINED));

    let probe = ctx.new_block(&format!("{}_step.probe", layout.stem));
    let slow = ctx.new_cold_block(&format!("{}_step.slow", layout.stem));
    let found = ctx.new_cold_block(&format!("{}_step.found", layout.stem));
    let merge = ctx.new_block(&format!("{}_step.merge", layout.stem));
    let probe_label = ctx.block_label(probe);
    let slow_label = ctx.block_label(slow);
    let found_label = ctx.block_label(found);
    let merge_label = ctx.block_label(merge);

    let boxed = super::lower_expr(ctx, step.collection)?;
    let blk = ctx.block();
    let cursor = blk.load(DOUBLE, &cursor_slot);
    let epoch = blk.load(DOUBLE, &epoch_slot);
    let index = blk.fptosi(DOUBLE, &cursor, I32);
    let handle = admit_receiver(ctx, layout, &boxed, "step", &slow_label);
    let current_epoch = load_header_u32(ctx, &handle, layout.epoch);
    let used = load_header_u32(ctx, &handle, layout.used);
    let blk = ctx.block();
    let current_epoch = blk.uitofp(I32, &current_epoch, DOUBLE);
    let same_epoch = blk.fcmp("oeq", &current_epoch, &epoch);
    let in_range = blk.icmp_ult(I32, &index, &used);
    let readable = blk.and(I1, &same_epoch, &in_range);
    blk.cond_br(&readable, &probe_label, &slow_label);

    ctx.current_block = probe;
    let entry = entry_addr(ctx, layout, &handle, &index);
    let blk = ctx.block();
    let key_ptr = blk.inttoptr(I64, &entry);
    let fast_key = blk.load(DOUBLE, &key_ptr);
    let fast_value = match layout.value_fn {
        Some(_) if reads > 0 => {
            let value_addr = blk.add(I64, &entry, "8");
            let value_ptr = blk.inttoptr(I64, &value_addr);
            blk.load(DOUBLE, &value_ptr)
        }
        _ => undefined.clone(),
    };
    let key_bits = blk.bitcast_double_to_i64(&fast_key);
    let is_live = blk.icmp_ne(I64, &key_bits, TAG_HOLE_I64);
    let probe_pred = blk.label.clone();
    blk.cond_br(&is_live, &merge_label, &slow_label);

    ctx.current_block = slow;
    let blk = ctx.block();
    let next = blk.call(
        DOUBLE,
        layout.next_fn,
        &[(DOUBLE, &boxed), (DOUBLE, &cursor), (DOUBLE, &epoch)],
    );
    blk.store(DOUBLE, &next, &cursor_slot);
    let boxed = super::lower_expr(ctx, step.collection)?;
    let blk = ctx.block();
    let epoch = blk.call(DOUBLE, layout.epoch_fn, &[(DOUBLE, &boxed)]);
    blk.store(DOUBLE, &epoch, &epoch_slot);
    let exists = blk.fcmp("oge", &next, "0.0");
    let miss_pred = blk.label.clone();
    blk.cond_br(&exists, &found_label, &merge_label);

    ctx.current_block = found;
    let (mut slow_key, mut slow_value) = (undefined.clone(), undefined.clone());
    if reads > 0 {
        let index = ctx.block().fptosi(DOUBLE, &next, I32);
        let read = |ctx: &mut FnCtx<'_>, runtime_fn: &str| -> Result<String> {
            let boxed = super::lower_expr(ctx, step.collection)?;
            let blk = ctx.block();
            let handle = unbox_to_i64(blk, &boxed);
            Ok(blk.call(DOUBLE, runtime_fn, &[(I64, &handle), (I32, &index)]))
        };
        slow_key = read(ctx, layout.key_fn)?;
        if let Some(value_fn) = layout.value_fn {
            // The read of the value may collect.
            (slow_key, slow_value) = rooting::with_rooted_group(ctx, 1, |ctx, roots| {
                let key = roots.adopt_emitted(ctx, rooting::Repr::Boxed, &slow_key, true);
                let value = read(ctx, value_fn)?;
                Ok((roots.reread_emitted(ctx, key), value))
            })?;
        }
    }
    let blk = ctx.block();
    let found_pred = blk.label.clone();
    blk.br(&merge_label);

    ctx.current_block = merge;
    let blk = ctx.block();
    let answer = blk.phi(
        I1,
        &[
            ("true", &probe_pred),
            ("true", &found_pred),
            ("false", &miss_pred),
        ],
    );
    let mut entry_phi = |fast: &str, slow: &str| {
        blk.phi(
            DOUBLE,
            &[
                (fast, &probe_pred),
                (slow, &found_pred),
                (&undefined, &miss_pred),
            ],
        )
    };
    let key = entry_phi(&fast_key, &slow_key);
    let value = entry_phi(&fast_value, &slow_value);
    ctx.walk_entry = (reads > 0).then_some(WalkEntry {
        collection: step.collection_id,
        cursor: step.cursor,
        key,
        value,
        body_block,
        reads,
    });
    Ok(Some(answer))
}

#[cfg(test)]
mod layout_tests {
    use super::*;

    /// The value the runtime pins with `<needle><digits>`. The LP64 assertions
    /// come first in both files.
    fn pinned(src: &str, needle: &str) -> usize {
        let rest = src
            .split_once(needle)
            .unwrap_or_else(|| panic!("`{needle}` not found in the runtime source"))
            .1;
        let digits: String = rest.chars().take_while(char::is_ascii_digit).collect();
        digits.parse().expect("a decimal literal")
    }

    #[test]
    fn the_layouts_are_the_runtimes() {
        for (layout, src, header, buffer) in [
            (
                &MAP,
                include_str!("../../../perry-runtime/src/map.rs"),
                "MapHeader",
                "entries",
            ),
            (
                &SET,
                include_str!("../../../perry-runtime/src/set.rs"),
                "SetHeader",
                "elements",
            ),
        ] {
            let offset = |field: &str| pinned(src, &format!("offset_of!({header}, {field}) == "));
            assert_eq!(layout.used, offset("used").to_string(), "{header}::used");
            assert_eq!(
                layout.epoch,
                offset("compaction_epoch").to_string(),
                "{header}::compaction_epoch"
            );
            assert_eq!(
                BUFFER_OFFSET,
                offset(buffer).to_string(),
                "{header}::{buffer}"
            );
        }
    }
}
