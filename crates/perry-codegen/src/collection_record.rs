//! The inline steps of a fused for-of record that walks a `Map` or a `Set`
//! (runtime `iterator_stack_record::enter_collection`).
//!
//! The record holds the collection, a raw cursor in its `next` word and the
//! compaction epoch the cursor counts from in its `state` word. What the record
//! walks never changes while the loop runs, so the loop asks once, in front of
//! its first test ([`begin`]). A step whose cursor names a live entry reads it
//! here, and a cursor behind the last entry ends the loop here; a hole and a
//! squeeze since the last step take the record's cold dispatcher.
//!
//! The entry of a `Map` is a pair. A loop whose head only takes it apart
//! (`for (const [k, v] of m)`) makes none: the step leaves the key and the value
//! in the record's `value` and `index` words, which are GC roots, and the
//! pattern reads them there.

use anyhow::Result;
use perry_hir::{Expr, Stmt};

use crate::array_record_stack::Record;
use crate::expr::FnCtx;
use crate::nanbox::{POINTER_MASK_I64, TAG_HOLE_I64};
use crate::types::{DOUBLE, I1, I32, I64, I8};

/// What a step reads of a collection's header, in bytes from its start.
///
/// `perry-codegen` does not depend on `perry-runtime`: `layout_tests` compares
/// these with the runtime's `offset_of!` assertions.
struct Layout {
    stem: &'static str,
    /// Raw extent: a live raw index is always below it.
    used: &'static str,
    epoch: &'static str,
    /// log2 of the bytes per entry.
    entry_shift: &'static str,
}

/// Offset of the entry buffer pointer in both headers.
const BUFFER_OFFSET: &str = "8";
const GC_TYPE_MAP: &str = "8";

const MAP: Layout = Layout {
    stem: "map",
    used: "32",
    epoch: "36",
    entry_shift: "4",
};
const SET: Layout = Layout {
    stem: "set",
    used: "24",
    epoch: "28",
    entry_shift: "3",
};

/// The collection a fused loop may walk.
pub(crate) struct CollectionLoop {
    /// The loop's record, by its mode local.
    mode: u32,
    /// `i1`: the record walks a collection.
    walks: String,
    /// `i1`: that collection is a `Map`.
    is_map: String,
    head: Option<PairHead>,
}

/// A loop head that takes the pair of a `Map` entry apart.
struct PairHead {
    /// The local the array pattern destructures.
    source: u32,
    record: Record,
    lowered: bool,
}

/// The entry an array pattern may bind in place of its source's elements.
pub(crate) struct Entry {
    /// `i1`: the step left an entry, and the source holds no pair.
    pub is_map: String,
    pub key_word: String,
    pub value_word: String,
    record: Record,
}

/// The local that the array pattern at the head of `body` destructures, when
/// that pattern is the only reader of the step's value. `body` starts with the
/// record's output transfer and `state = 0`; compiler-owned aliases of the
/// output lead to the pattern.
fn pair_source(ctx: &FnCtx<'_>, output: u32, body: &[Stmt]) -> Option<u32> {
    let mut source = output;
    for (at, stmt) in body.iter().enumerate().skip(2) {
        match stmt {
            Stmt::Let {
                id,
                init: Some(Expr::LocalGet(from)),
                ..
            } if *from == source => source = *id,
            _ => {
                return crate::stmt::binds_elements_directly(ctx, &body[at..], source)
                    .then_some(source)
            }
        }
    }
    None
}

/// Ask what the record of the loop over `condition` walks. Returns the state of
/// the enclosing loop for [`end`].
pub(crate) fn begin(
    ctx: &mut FnCtx<'_>,
    condition: Option<&Expr>,
    body: &[Stmt],
) -> Result<Option<CollectionLoop>> {
    let record = crate::array_record_stack::fused_record(ctx, condition);
    // The offsets are LP64: on ILP32 every step takes the dispatcher.
    let Some((protocol, r)) = record.filter(|_| !crate::codegen::helpers::ilp32_target()) else {
        return Ok(ctx.collection_loop.take());
    };
    let head = pair_source(ctx, r.value, body).map(|source| PairHead {
        source,
        record: r.clone(),
        lowered: false,
    });

    let cursor_idx = ctx.new_block("collection.cursor");
    let kind_idx = ctx.new_block("collection.kind");
    let ready_idx = ctx.new_block("collection.ready");
    let cursor_label = ctx.block_label(cursor_idx);
    let kind_label = ctx.block_label(kind_idx);
    let ready_label = ctx.block_label(ready_idx);
    let protocol = crate::lower_conditional::lower_test(ctx, protocol)?;
    let entry_pred = ctx.block().label.clone();
    ctx.block().cond_br(&protocol, &cursor_label, &ready_label);

    // Entry left the cursor 0 there; a captured `next` compares unordered.
    ctx.current_block = cursor_idx;
    let next = ctx.block().load_volatile(DOUBLE, &r.fields[1]);
    let is_cursor = ctx.block().fcmp("oeq", &next, "0.0");
    let cursor_pred = ctx.block().label.clone();
    ctx.block().cond_br(&is_cursor, &kind_label, &ready_label);

    ctx.current_block = kind_idx;
    let handle = payload(ctx, &r);
    let blk = ctx.block();
    let type_addr = blk.sub(I64, &handle, "8");
    let type_ptr = blk.inttoptr(I64, &type_addr);
    let obj_type = blk.load(I8, &type_ptr);
    let is_map = blk.icmp_eq(I8, &obj_type, GC_TYPE_MAP);
    let kind_pred = blk.label.clone();
    blk.br(&ready_label);

    ctx.current_block = ready_idx;
    let mut from_kind = |of_collection: &str| {
        ctx.block().phi(
            I1,
            &[
                ("false", &entry_pred),
                ("false", &cursor_pred),
                (of_collection, &kind_pred),
            ],
        )
    };
    let walks = from_kind("true");
    let is_map = from_kind(&is_map);
    Ok(ctx.collection_loop.replace(CollectionLoop {
        mode: r.mode,
        walks,
        is_map,
        head,
    }))
}

/// Restore the state [`begin`] returned.
pub(crate) fn end(ctx: &mut FnCtx<'_>, outer: Option<CollectionLoop>) -> Result<()> {
    let ended = std::mem::replace(&mut ctx.collection_loop, outer);
    // Such a loop would bind the elements of a value that is not there.
    if ended.is_some_and(|l| l.head.is_some_and(|head| !head.lowered)) {
        anyhow::bail!("the head of a for-of over Map entries was not lowered as a pattern");
    }
    Ok(())
}

/// The entry that the pattern over `source` may bind.
pub(crate) fn take_entry(ctx: &mut FnCtx<'_>, source: u32) -> Option<Entry> {
    let of = ctx.collection_loop.as_mut()?;
    let head = of.head.as_mut().filter(|head| head.source == source)?;
    head.lowered = true;
    Some(Entry {
        is_map: of.is_map.clone(),
        key_word: head.record.fields[5].clone(),
        value_word: head.record.fields[2].clone(),
        record: head.record.clone(),
    })
}

/// Give `source` the pair its step did not make, for a pattern that is lowered
/// statement by statement after all.
pub(crate) fn pair_entry(ctx: &mut FnCtx<'_>, source: u32) -> Result<()> {
    let Some(entry) = take_entry(ctx, source) else {
        return Ok(());
    };
    let pair_idx = ctx.new_block("collection.pair");
    let paired_idx = ctx.new_block("collection.paired");
    let pair_label = ctx.block_label(pair_idx);
    let paired_label = ctx.block_label(paired_idx);
    ctx.block()
        .cond_br(&entry.is_map, &pair_label, &paired_label);
    ctx.current_block = pair_idx;
    let pair = crate::array_record_stack::dispatch(ctx, &entry.record, "8");
    crate::expr::invalidate_local_write_facts(ctx, source);
    crate::expr::bind_lowered_value_to_local(ctx, source, &pair, &Expr::LocalGet(source))?;
    ctx.block().br(&paired_label);
    ctx.current_block = paired_idx;
    Ok(())
}

/// The address of the collection. Read from the record's root at every step:
/// the body may collect, which moves it.
fn payload(ctx: &mut FnCtx<'_>, r: &Record) -> String {
    let blk = ctx.block();
    let payload = blk.load_volatile(DOUBLE, &r.fields[0]);
    let bits = blk.bitcast_double_to_i64(&payload);
    blk.and(I64, &bits, POINTER_MASK_I64)
}

/// An edge of a step into the merge of the record's test.
pub(crate) struct StepEdge {
    pub value: String,
    /// `i1`: there is an entry.
    pub ready: &'static str,
    pub pred: String,
}

/// The step of a record in protocol mode, from the current block. It enters
/// `merge` with the value of an entry or at the end, or `cold` with the record
/// unchanged. Returns the edges into `merge` and the dispatcher's operation for
/// `cold`.
pub(crate) fn lower_step(
    ctx: &mut FnCtx<'_>,
    r: &Record,
    cold: &str,
    merge: &str,
) -> (Vec<StepEdge>, &'static str) {
    let of = ctx.collection_loop.as_ref().filter(|of| of.mode == r.mode);
    let Some(of) = of else {
        ctx.block().br(cold);
        return (Vec::new(), "6");
    };
    let (walks, is_map, unpaired) = (of.walks.clone(), of.is_map.clone(), of.head.is_some());
    let step_idx = ctx.new_block("collection.step");
    let set_idx = ctx.new_block("collection.set");
    let step_label = ctx.block_label(step_idx);
    let set_label = ctx.block_label(set_idx);
    // A pair is made out of line.
    let map = unpaired.then(|| ctx.new_block("collection.map"));
    let map_label = map.map_or_else(|| cold.to_string(), |map_idx| ctx.block_label(map_idx));
    ctx.block().cond_br(&walks, &step_label, cold);

    ctx.current_block = step_idx;
    let handle = payload(ctx, r);
    let blk = ctx.block();
    let cursor = blk.load_volatile(DOUBLE, &r.fields[1]);
    let epoch = blk.load_volatile(DOUBLE, &r.fields[3]);
    blk.cond_br(&is_map, &map_label, &set_label);

    ctx.current_block = set_idx;
    let end_idx = ctx.new_block("collection.end");
    let end_label = ctx.block_label(end_idx);
    let (element, _) = live_entry(ctx, &SET, &handle, &cursor, &epoch, (&end_label, cold));
    advance(ctx, r, &cursor);
    let mut steps = vec![StepEdge {
        value: element,
        ready: "true",
        pred: ctx.block().label.clone(),
    }];
    ctx.block().br(merge);

    if let Some(map_idx) = map {
        ctx.current_block = map_idx;
        let (key, address) = live_entry(ctx, &MAP, &handle, &cursor, &epoch, (&end_label, cold));
        advance(ctx, r, &cursor);
        let blk = ctx.block();
        let value_addr = blk.add(I64, &address, "8");
        let value_ptr = blk.inttoptr(I64, &value_addr);
        let value = blk.load(DOUBLE, &value_ptr);
        blk.store_volatile(DOUBLE, &key, &r.fields[5]);
        blk.store_volatile(DOUBLE, &value, &r.fields[2]);
        steps.push(StepEdge {
            value: undefined(),
            ready: "true",
            pred: blk.label.clone(),
        });
        blk.br(merge);
    }

    // The plan's release after the loop ends the custody of the collection.
    ctx.current_block = end_idx;
    let blk = ctx.block();
    if unpaired {
        blk.store_volatile(DOUBLE, &undefined(), &r.fields[5]);
        blk.store_volatile(DOUBLE, &undefined(), &r.fields[2]);
    }
    steps.push(StepEdge {
        value: undefined(),
        ready: "false",
        pred: blk.label.clone(),
    });
    blk.br(merge);
    (steps, if unpaired { "7" } else { "6" })
}

/// What the dispatcher's step `value` binds: nothing for an unpaired entry,
/// which stays in its words. Any other value leaves the `value` word.
pub(crate) fn cold_value(ctx: &mut FnCtx<'_>, r: &Record, value: String) -> String {
    let of = ctx.collection_loop.as_ref();
    let is_map = of
        .filter(|of| of.mode == r.mode && of.head.is_some())
        .map(|of| of.is_map.clone());
    let absent = undefined();
    let Some(is_map) = is_map else {
        ctx.block().store_volatile(DOUBLE, &absent, &r.fields[5]);
        return value;
    };
    let blk = ctx.block();
    let kept = blk.select(I1, &is_map, DOUBLE, &value, &absent);
    blk.store_volatile(DOUBLE, &kept, &r.fields[5]);
    blk.select(I1, &is_map, DOUBLE, &absent, &value)
}

fn undefined() -> String {
    crate::nanbox::double_literal(f64::from_bits(crate::nanbox::TAG_UNDEFINED))
}

/// The key and the address of the entry `cursor` names. Leaves for `end` when
/// the cursor is behind the last entry, and for `cold` when the entry is a hole
/// or entries were squeezed since `epoch`. The entry is the next one: every raw
/// index below a collection's first live entry holds a hole.
fn live_entry(
    ctx: &mut FnCtx<'_>,
    layout: &Layout,
    handle: &str,
    cursor: &str,
    epoch: &str,
    (end, cold): (&str, &str),
) -> (String, String) {
    let current_idx = ctx.new_block(&format!("collection.{}.current", layout.stem));
    let current_label = ctx.block_label(current_idx);
    let probe_idx = ctx.new_block(&format!("collection.{}.probe", layout.stem));
    let live_idx = ctx.new_block(&format!("collection.{}.live", layout.stem));
    let probe_label = ctx.block_label(probe_idx);
    let live_label = ctx.block_label(live_idx);

    let epoch_now = header_field(ctx, handle, layout.epoch);
    let blk = ctx.block();
    let epoch_now = blk.uitofp(I32, &epoch_now, DOUBLE);
    let same_epoch = blk.fcmp("oeq", &epoch_now, epoch);
    blk.cond_br(&same_epoch, &current_label, cold);

    ctx.current_block = current_idx;
    let used = header_field(ctx, handle, layout.used);
    let blk = ctx.block();
    let index = blk.fptoui(DOUBLE, cursor, I32);
    let in_range = blk.icmp_ult(I32, &index, &used);
    blk.cond_br(&in_range, &probe_label, end);

    ctx.current_block = probe_idx;
    let blk = ctx.block();
    let buffer_addr = blk.add(I64, handle, BUFFER_OFFSET);
    let buffer_ptr = blk.inttoptr(I64, &buffer_addr);
    let buffer = blk.load(I64, &buffer_ptr);
    let index = blk.zext(I32, &index, I64);
    let offset = blk.shl(I64, &index, layout.entry_shift);
    let address = blk.add(I64, &buffer, &offset);
    let key_ptr = blk.inttoptr(I64, &address);
    let key = blk.load(DOUBLE, &key_ptr);
    let key_bits = blk.bitcast_double_to_i64(&key);
    let is_live = blk.icmp_ne(I64, &key_bits, TAG_HOLE_I64);
    blk.cond_br(&is_live, &live_label, cold);
    ctx.current_block = live_idx;
    (key, address)
}

fn header_field(ctx: &mut FnCtx<'_>, handle: &str, offset: &str) -> String {
    let blk = ctx.block();
    let addr = blk.add(I64, handle, offset);
    let ptr = blk.inttoptr(I64, &addr);
    blk.load(I32, &ptr)
}

fn advance(ctx: &mut FnCtx<'_>, r: &Record, cursor: &str) {
    let blk = ctx.block();
    let next = blk.fadd(cursor, "1.0");
    blk.store_volatile(DOUBLE, &next, &r.fields[1]);
}

#[cfg(test)]
#[path = "collection_record_tests.rs"]
mod tests;
