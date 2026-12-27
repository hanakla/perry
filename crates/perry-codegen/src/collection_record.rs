//! The inline entry and steps of a fused for-of record that walks a `Map` or a
//! `Set` (runtime `iterator_stack_record::enter_collection`).
//!
//! The record holds the collection. The loop's own index is the raw cursor: both
//! go up by one per step. What the record walks and the compaction epoch the
//! cursor counts from are plain values ([`Slots`]). The record's words for the
//! cursor and the epoch are current only while its dispatcher runs. A step
//! whose cursor names a live entry reads it here, and a cursor behind the last
//! entry ends the loop here; a hole and a squeeze since the last step take the
//! dispatcher.
//!
//! The entry of a `Map` is a pair. A loop whose head only takes it apart
//! (`for (const [k, v] of m)`) makes none: the step leaves the key and the value
//! in the record's `value` and `index` words, which are GC roots, and the
//! pattern reads them there.

use anyhow::Result;
use perry_abi::ObjectMeta;
use perry_hir::{Expr, Stmt};

use crate::array_record_stack::Record;
use crate::expr::FnCtx;
use crate::nanbox::{POINTER_MASK_I64, POINTER_TAG_TOP16_I64, TAG_FALSE_I64, TAG_HOLE_I64};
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
    /// The cell's `ObjectMeta`, or null.
    metadata: &'static str,
    /// log2 of the bytes per entry.
    entry_shift: &'static str,
}

/// Offset of the entry buffer pointer in both headers.
const BUFFER_OFFSET: &str = "8";
const GC_TYPE_MAP: &str = "8";
const GC_TYPE_SET: &str = "12";
/// Clears the one bit in which [`GC_TYPE_MAP`] and [`GC_TYPE_SET`] differ.
const SAME_TYPE_BITS: &str = "-5";

const MAP: Layout = Layout {
    stem: "map",
    used: "32",
    epoch: "36",
    metadata: "24",
    entry_shift: "4",
};
const SET: Layout = Layout {
    stem: "set",
    used: "24",
    epoch: "28",
    metadata: "16",
    entry_shift: "3",
};

/// The plain `i32` slots of a record that may walk a collection.
#[derive(Clone)]
pub(crate) struct Slots {
    /// One of the `KIND_`s. One comparison with a constant tells what a step
    /// asks, so a loop over an array holds no other value for its sake.
    kind: String,
    /// Read and written in memory: a register for it has to be saved by the
    /// whole function, whatever its loop gets.
    epoch: String,
}

const KIND_ARRAY: &str = "0";
const KIND_MAP: &str = "1";
const KIND_SET: &str = "2";
const KIND_ITERATOR: &str = "3";

impl Slots {
    /// `None`: every step takes the dispatcher. The offsets are LP64.
    pub(crate) fn new(ctx: &mut FnCtx<'_>) -> Option<Self> {
        if crate::codegen::helpers::ilp32_target() {
            return None;
        }
        let mut slot = || {
            let slot = ctx.func.alloca_entry(I32);
            ctx.func.entry_allocas_push_store(I32, "0", &slot);
            slot
        };
        Some(Slots {
            kind: slot(),
            epoch: slot(),
        })
    }

    /// `i1`: the record walks an iterator.
    pub(crate) fn walks_an_iterator(&self, ctx: &mut FnCtx<'_>) -> String {
        let kind = ctx.block().load(I32, &self.kind);
        ctx.block().icmp_eq(I32, &kind, KIND_ITERATOR)
    }
}

/// The collection a fused loop may walk.
pub(crate) struct CollectionLoop {
    /// The loop's record, by its mode local.
    mode: u32,
    /// `i1`: a record in protocol mode walks a collection.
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
/// record's output transfer and `state = 0`; names of the output lead to the
/// pattern. One of them may be the program's (`const e` in
/// `for (const e of m) { const [k, v] = e; … }`), so none may have another
/// reader. The scope of a `var`, which is mutable here, is wider than `body`.
fn pair_source(ctx: &FnCtx<'_>, output: u32, body: &[Stmt]) -> Option<u32> {
    let mut names = Vec::new();
    let mut source = output;
    let pattern = body.iter().skip(2).position(|stmt| match stmt {
        Stmt::Let {
            id,
            init: Some(Expr::LocalGet(from)),
            mutable: false,
            ..
        } if *from == source => {
            names.push(*id);
            source = *id;
            false
        }
        _ => true,
    })?;
    if !crate::stmt::binds_elements_directly(ctx, &body[pattern + 2..], source) {
        return None;
    }
    // The pattern's own source is the compiler's.
    names.pop();
    let mut reads = Vec::new();
    let mut visited = Default::default();
    for stmt in body {
        perry_hir::collect_local_refs_stmt(stmt, &mut reads, &mut visited);
    }
    let read_once = |name: &u32| reads.iter().filter(|read| *read == name).count() == 1;
    names
        .iter()
        .all(|name| read_once(name) && crate::stmt::is_private(ctx, *name))
        .then_some(source)
}

/// Ask what the record of the loop over `condition` walks. Returns the state of
/// the enclosing loop for [`end`].
pub(crate) fn begin(
    ctx: &mut FnCtx<'_>,
    condition: Option<&Expr>,
    body: &[Stmt],
) -> Result<Option<CollectionLoop>> {
    let r = crate::array_record_stack::fused_record(ctx, condition);
    let Some((r, slots)) = r.and_then(|r| r.collection.clone().map(|slots| (r, slots))) else {
        return Ok(ctx.collection_loop.take());
    };
    let head = pair_source(ctx, r.value, body).map(|source| PairHead {
        source,
        record: r.clone(),
        lowered: false,
    });
    let blk = ctx.block();
    let kind = blk.load(I32, &slots.kind);
    let walks = blk.icmp_ne(I32, &kind, KIND_ITERATOR);
    let is_map = blk.icmp_eq(I32, &kind, KIND_MAP);
    Ok(ctx.collection_loop.replace(CollectionLoop {
        mode: r.mode,
        walks,
        is_map,
        head,
    }))
}

/// Enter the record over `value`, which its payload word holds. A `Map` or a
/// `Set` without a key or a prototype of its own reads the intrinsic
/// `@@iterator`, whose iterator's `next` is final too (`perry_abi::lock`): it is
/// entered here. `enter` calls the runtime for any other value. Returns the
/// runtime's verdict and the record's kind, which is not [`KIND_ARRAY`] exactly
/// in protocol mode.
pub(crate) fn lower_entry(
    ctx: &mut FnCtx<'_>,
    r: &Record,
    slots: &Slots,
    value: &str,
    enter: impl FnOnce(&mut FnCtx<'_>) -> String,
) -> (String, String) {
    let cell_idx = ctx.new_block("collection.entry.cell");
    let meta_idx = ctx.new_block("collection.entry.meta");
    let owned_idx = ctx.new_block("collection.entry.owned");
    let plain_idx = ctx.new_block("collection.entry.plain");
    let call_idx = ctx.new_block("collection.entry.call");
    let word_idx = ctx.new_block("collection.entry.word");
    let backing_idx = ctx.new_block("collection.entry.backing");
    let done_idx = ctx.new_block("collection.entry.done");
    let cell_label = ctx.block_label(cell_idx);
    let meta_label = ctx.block_label(meta_idx);
    let owned_label = ctx.block_label(owned_idx);
    let plain_label = ctx.block_label(plain_idx);
    let call_label = ctx.block_label(call_idx);
    let word_label = ctx.block_label(word_idx);
    let backing_label = ctx.block_label(backing_idx);
    let done_label = ctx.block_label(done_idx);

    // A heap pointer above the handle band has a header.
    let blk = ctx.block();
    let bits = blk.bitcast_double_to_i64(value);
    let handle = blk.and(I64, &bits, POINTER_MASK_I64);
    let top16 = blk.lshr(I64, &bits, "48");
    let is_pointer = blk.icmp_eq(I64, &top16, POINTER_TAG_TOP16_I64);
    let band = crate::expr::receiver_range::HANDLE_BAND_TOP_LITERAL;
    let above_band = blk.icmp_ugt(I64, &handle, band);
    let has_header = blk.and(I1, &is_pointer, &above_band);
    blk.cond_br(&has_header, &cell_label, &call_label);

    // One test for an array, the most common value here.
    ctx.current_block = cell_idx;
    let obj_type = cell_type(ctx, &handle);
    let blk = ctx.block();
    let same_bits = blk.and(I8, &obj_type, SAME_TYPE_BITS);
    let is_collection = blk.icmp_eq(I8, &same_bits, GC_TYPE_MAP);
    blk.cond_br(&is_collection, &meta_label, &call_label);

    ctx.current_block = meta_idx;
    let blk = ctx.block();
    let is_map = blk.icmp_eq(I8, &obj_type, GC_TYPE_MAP);
    let kind = blk.select(I1, &is_map, I32, KIND_MAP, KIND_SET);
    let offset = blk.select(I1, &is_map, I64, MAP.metadata, SET.metadata);
    let meta_addr = blk.add(I64, &handle, &offset);
    let meta_ptr = blk.inttoptr(I64, &meta_addr);
    let meta = blk.load(I64, &meta_ptr);
    let has_none = blk.icmp_eq(I64, &meta, "0");
    blk.cond_br(&has_none, &plain_label, &owned_label);

    // The metadata also holds the runtime's own words, such as the index of a
    // larger `Set`. An own key is in `expando`, an own link in `prototype`.
    ctx.current_block = owned_idx;
    let blk = ctx.block();
    let mut word = |offset: usize| {
        let addr = blk.add(I64, &meta, &offset.to_string());
        let ptr = blk.inttoptr(I64, &addr);
        blk.load(I64, &ptr)
    };
    let prototype = word(std::mem::offset_of!(ObjectMeta, prototype));
    let expando = word(std::mem::offset_of!(ObjectMeta, expando));
    let owned = blk.or(I64, &prototype, &expando);
    let is_plain = blk.icmp_eq(I64, &owned, "0");
    blk.cond_br(&is_plain, &plain_label, &call_label);

    // A number there tells the dispatcher that the record walks a collection,
    // and the other word is the epoch the cursor counts from.
    ctx.current_block = plain_idx;
    ctx.block().store_volatile(DOUBLE, "0.0", &r.fields[1]);
    ctx.block().store_volatile(DOUBLE, "0.0", &r.fields[3]);
    count_path(ctx, "32");
    ctx.block().br(&done_label);

    ctx.current_block = call_idx;
    let called = enter(ctx);
    let blk = ctx.block();
    let bit = blk.and(I32, &called, "1");
    let protocol = blk.icmp_ne(I32, &bit, "0");
    let called_kind = blk.select(I1, &protocol, I32, KIND_ITERATOR, KIND_ARRAY);
    let call_pred = blk.label.clone();
    blk.cond_br(&protocol, &word_label, &done_label);

    // The runtime left the cursor 0, or a captured `next`, which compares
    // unordered. The payload is then the backing of a subclass instance.
    ctx.current_block = word_idx;
    let next = ctx.block().load_volatile(DOUBLE, &r.fields[1]);
    let is_cursor = ctx.block().fcmp("oeq", &next, "0.0");
    ctx.block().cond_br(&is_cursor, &backing_label, &done_label);

    ctx.current_block = backing_idx;
    let backing = payload(ctx, r);
    let obj_type = cell_type(ctx, &backing);
    let blk = ctx.block();
    let is_map = blk.icmp_eq(I8, &obj_type, GC_TYPE_MAP);
    let is_set = blk.icmp_eq(I8, &obj_type, GC_TYPE_SET);
    let other = blk.select(I1, &is_set, I32, KIND_SET, KIND_ITERATOR);
    let backing_kind = blk.select(I1, &is_map, I32, KIND_MAP, &other);
    blk.br(&done_label);

    ctx.current_block = done_idx;
    let blk = ctx.block();
    let verdict = blk.phi(
        I32,
        &[
            ("1", &plain_label),
            (&called, &call_pred),
            (&called, &word_label),
            (&called, &backing_label),
        ],
    );
    let kind = blk.phi(
        I32,
        &[
            (&kind, &plain_label),
            (&called_kind, &call_pred),
            (KIND_ITERATOR, &word_label),
            (&backing_kind, &backing_label),
        ],
    );
    blk.store(I32, &kind, &slots.kind);
    blk.store_volatile(I32, "0", &slots.epoch);
    (verdict, kind)
}

/// The type byte in the header of the cell at `handle`.
fn cell_type(ctx: &mut FnCtx<'_>, handle: &str) -> String {
    let blk = ctx.block();
    let type_addr = blk.sub(I64, handle, "8");
    let type_ptr = blk.inttoptr(I64, &type_addr);
    blk.load(I8, &type_ptr)
}

/// Restore the state [`begin`] returned.
pub(crate) fn end(ctx: &mut FnCtx<'_>, outer: Option<CollectionLoop>) -> Result<()> {
    let ended = std::mem::replace(&mut ctx.collection_loop, outer);
    let Some(head) = ended.and_then(|l| l.head) else {
        return Ok(());
    };
    // Such a loop would bind the elements of a value that is not there.
    if !head.lowered {
        anyhow::bail!("the head of a for-of over Map entries was not lowered as a pattern");
    }
    // The last entry would stay alive as long as the frame.
    if !ctx.block().is_terminated() {
        for word in [2, 5] {
            ctx.block()
                .store_volatile(DOUBLE, &undefined(), &head.record.fields[word]);
        }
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
/// `merge` with the value of an entry or at the end of a collection, and `cold`
/// when the record walks an iterator. `index` is the value of the loop's index,
/// the local `counter`. Returns the edges into `merge`.
pub(crate) fn lower_step(
    ctx: &mut FnCtx<'_>,
    r: &Record,
    (counter, index): (u32, &str),
    cold: &str,
    merge: &str,
) -> Result<Vec<StepEdge>> {
    let of = ctx.collection_loop.as_ref().filter(|of| of.mode == r.mode);
    let (Some(of), Some(slots)) = (of, &r.collection) else {
        ctx.block().br(cold);
        return Ok(Vec::new());
    };
    let (walks, is_map, unpaired) = (of.walks.clone(), of.is_map.clone(), of.head.is_some());
    let step_idx = ctx.new_block("collection.step");
    let set_idx = ctx.new_block("collection.set");
    let slow_idx = ctx.new_cold_block("collection.slow");
    let resumed_idx = ctx.new_cold_block("collection.resumed");
    let end_idx = ctx.new_block("collection.end");
    let step_label = ctx.block_label(step_idx);
    let set_label = ctx.block_label(set_idx);
    let slow_label = ctx.block_label(slow_idx);
    let resumed_label = ctx.block_label(resumed_idx);
    let end_label = ctx.block_label(end_idx);
    // A pair is made out of line.
    let map = unpaired.then(|| ctx.new_block("collection.map"));
    let map_label = map.map_or_else(|| slow_label.clone(), |map_idx| ctx.block_label(map_idx));
    ctx.block().cond_br(&walks, &step_label, cold);

    ctx.current_block = step_idx;
    let handle = payload(ctx, r);
    let blk = ctx.block();
    let cursor = blk.fptoui(DOUBLE, index, I32);
    let epoch = blk.load_volatile(I32, &slots.epoch);
    blk.cond_br(&is_map, &map_label, &set_label);
    let at = Position {
        handle: &handle,
        cursor: &cursor,
        epoch: &epoch,
        end: &end_label,
        slow: &slow_label,
    };

    ctx.current_block = set_idx;
    let (element, _) = live_entry(ctx, &SET, &at);
    let mut steps = vec![StepEdge {
        value: element,
        ready: "true",
        pred: ctx.block().label.clone(),
    }];
    ctx.block().br(merge);

    if let Some(map_idx) = map {
        ctx.current_block = map_idx;
        let (key, address) = live_entry(ctx, &MAP, &at);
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

    // The dispatcher counts in the record's own words.
    ctx.current_block = slow_idx;
    let blk = ctx.block();
    let epoch = blk.uitofp(I32, &epoch, DOUBLE);
    blk.store_volatile(DOUBLE, index, &r.fields[1]);
    blk.store_volatile(DOUBLE, &epoch, &r.fields[3]);
    let operation = if unpaired { "7" } else { "6" };
    let done = crate::array_record_stack::dispatch(ctx, r, operation);
    let blk = ctx.block();
    let bits = blk.bitcast_double_to_i64(&done);
    let ready = blk.icmp_eq(I64, &bits, TAG_FALSE_I64);
    blk.cond_br(&ready, &resumed_label, &end_label);

    // The cursor is behind the entry, where the loop's update takes the index.
    ctx.current_block = resumed_idx;
    let blk = ctx.block();
    let word = blk.load_volatile(DOUBLE, &r.fields[3]);
    let epoch = blk.fptoui(DOUBLE, &word, I32);
    blk.store_volatile(I32, &epoch, &slots.epoch);
    let word = blk.load_volatile(DOUBLE, &r.fields[1]);
    let cursor = blk.fptoui(DOUBLE, &word, I32);
    let at = blk.sub(I32, &cursor, "1");
    let index = blk.uitofp(I32, &at, DOUBLE);
    crate::expr::invalidate_local_write_facts(ctx, counter);
    crate::expr::bind_lowered_value_to_local(ctx, counter, &index, &Expr::LocalGet(counter))?;
    let blk = ctx.block();
    let mut value = blk.load_volatile(DOUBLE, &r.fields[5]);
    let absent = undefined();
    let mut kept = absent.clone();
    if unpaired {
        // The key of a `Map` entry stays in its word.
        kept = blk.select(I1, &is_map, DOUBLE, &value, &absent);
        value = blk.select(I1, &is_map, DOUBLE, &absent, &value);
    }
    blk.store_volatile(DOUBLE, &kept, &r.fields[5]);
    steps.push(StepEdge {
        value,
        ready: "true",
        pred: blk.label.clone(),
    });
    blk.br(merge);

    // The plan's release after the loop ends the custody of the record's words.
    ctx.current_block = end_idx;
    steps.push(StepEdge {
        value: undefined(),
        ready: "false",
        pred: end_label.clone(),
    });
    ctx.block().br(merge);
    Ok(steps)
}

fn undefined() -> String {
    crate::nanbox::double_literal(f64::from_bits(crate::nanbox::TAG_UNDEFINED))
}

/// Where a step stands, and where it goes without an entry.
struct Position<'a> {
    handle: &'a str,
    cursor: &'a str,
    epoch: &'a str,
    /// The cursor is behind the last entry.
    end: &'a str,
    /// The entry is a hole, or entries were squeezed since `epoch`.
    slow: &'a str,
}

/// The key and the address of the entry the cursor names. It is the next one:
/// every raw index below a collection's first live entry holds a hole.
fn live_entry(ctx: &mut FnCtx<'_>, layout: &Layout, at: &Position<'_>) -> (String, String) {
    let current_idx = ctx.new_block(&format!("collection.{}.current", layout.stem));
    let probe_idx = ctx.new_block(&format!("collection.{}.probe", layout.stem));
    let live_idx = ctx.new_block(&format!("collection.{}.live", layout.stem));
    let current_label = ctx.block_label(current_idx);
    let probe_label = ctx.block_label(probe_idx);
    let live_label = ctx.block_label(live_idx);

    let epoch = header_field(ctx, at.handle, layout.epoch);
    let same_epoch = ctx.block().icmp_eq(I32, &epoch, at.epoch);
    ctx.block().cond_br(&same_epoch, &current_label, at.slow);

    ctx.current_block = current_idx;
    let used = header_field(ctx, at.handle, layout.used);
    let in_range = ctx.block().icmp_ult(I32, at.cursor, &used);
    ctx.block().cond_br(&in_range, &probe_label, at.end);

    ctx.current_block = probe_idx;
    let blk = ctx.block();
    let buffer_addr = blk.add(I64, at.handle, BUFFER_OFFSET);
    let buffer_ptr = blk.inttoptr(I64, &buffer_addr);
    let buffer = blk.load(I64, &buffer_ptr);
    let index = blk.zext(I32, at.cursor, I64);
    let offset = blk.shl(I64, &index, layout.entry_shift);
    let address = blk.add(I64, &buffer, &offset);
    let key_ptr = blk.inttoptr(I64, &address);
    let key = blk.load(DOUBLE, &key_ptr);
    let key_bits = blk.bitcast_double_to_i64(&key);
    let is_live = blk.icmp_ne(I64, &key_bits, TAG_HOLE_I64);
    blk.cond_br(&is_live, &live_label, at.slow);
    ctx.current_block = live_idx;
    count_path(ctx, if layout.stem == "map" { "24" } else { "28" });
    (key, address)
}

/// Adds one to the runtime's `PERRY_LOOP_PATHS`, `offset` bytes from its start.
fn count_path(ctx: &mut FnCtx<'_>, offset: &str) {
    let blk = ctx.block();
    let slot = blk.gep(I8, "@PERRY_LOOP_PATHS", &[(I64, offset)]);
    let count = blk.load_volatile(I32, &slot);
    let count = blk.add(I32, &count, "1");
    blk.store_volatile(I32, &count, &slot);
}

fn header_field(ctx: &mut FnCtx<'_>, handle: &str, offset: &str) -> String {
    let blk = ctx.block();
    let addr = blk.add(I64, handle, offset);
    let ptr = blk.inttoptr(I64, &addr);
    blk.load(I32, &ptr)
}

#[cfg(test)]
#[path = "collection_record_tests.rs"]
mod tests;
