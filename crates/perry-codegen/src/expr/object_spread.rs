//! `{ k: v, ...source, m: w }`: an object literal with spreads.
//!
//! A spread and the static keys around it are one copy: the result is born on
//! the layout that has all of them (`perry_runtime::object::spread`). The
//! first spread takes the keys before it with it, and every spread the keys
//! that follow it up to the next spread, a computed key, a repeated key or a
//! key that names an index; those are defined by name. The copy happens before
//! the keys after it are evaluated, and their slots hold `undefined` until
//! then, which nothing but the collector sees: the literal is not reachable
//! yet.
//!
//! The site holds no state. The source's shape keeps the layouts its copies
//! are born on, in a table (`ShapeSteps::spreads`) that the emitted code reads
//! from the shape's record: the row its hash names where the spread is
//! ([`emit_first`]), the others in [`COPY`]. Neither calls nor collects: they
//! decline where the runtime has to allocate or to look.
use anyhow::Result;
use perry_hir::{Expr, ObjectPart};

use super::{lower_expr, nanbox_pointer_inline, FnCtx};
use crate::function::LlFunction;
use crate::nanbox::{double_literal, TAG_UNDEFINED, TAG_UNDEFINED_I64};
use crate::rooting::{self, Arg, Repr, RootedAcc};
use crate::types::{DOUBLE, I1, I32, I64, I8, PTR};

/// The emitted copy, one definition per program.
pub(crate) const COPY: &str = "perry_object_spread_copy";
/// The most keys a spread takes from either side: the bytes of an `i64`.
const MAX_KEYS: usize = 8;
/// The facts of a row (`SpreadCopy`) that [`emit_first`] leaves to [`COPY`]: a
/// source that may lack a key (the top bit of `count`) and keys that do not
/// follow each other (the top bit of `base`).
const NOT_PLAIN: u64 = 1 << 7 | 1 << 15;
/// `offsetof` of a record's extension, and of the extension's steps.
const RECORD_EXTRAS: u64 = 56;
const EXTRAS_STEPS: u64 = 88;
/// A source is an object of the ordinary kind without a mark that its layout
/// does not show: its header word under this mask is the kind alone.
const KIND_MASK: u64 = 0xff
    | ((perry_abi::OBJ_FLAG_STABLE_TOMBSTONES | perry_abi::OBJ_FLAG_HAS_DESCRIPTORS) as u64) << 16;
/// The header word of a literal's birth, without its size.
const BORN: u64 = 2 | 0x02 << 8 | (perry_abi::OBJ_FLAG_PLAIN_ORDINARY as u64) << 16;

/// The static keys a spread takes with it.
struct Around<'a> {
    before: Vec<(&'a str, &'a Expr)>,
    after: Vec<(&'a str, &'a Expr)>,
    /// The keys the literal defines after those.
    room: usize,
}

/// The keys at the head of `parts` that a copy can be born with, none of them
/// in `taken`.
fn leading_keys<'a>(parts: &'a [ObjectPart], taken: &[(&str, &Expr)]) -> Vec<(&'a str, &'a Expr)> {
    let mut keys: Vec<(&str, &Expr)> = Vec::new();
    for part in parts {
        match part {
            ObjectPart::Define(key, value)
                if keys.len() < MAX_KEYS
                    && key != "__proto__"
                    && !key.contains('\0')
                    && !key.starts_with(|c: char| c.is_ascii_digit())
                    && taken.iter().chain(&keys).all(|(other, _)| other != key) =>
            {
                keys.push((key, value));
            }
            _ => break,
        }
    }
    keys
}

pub(crate) fn lower_object_spread(ctx: &mut FnCtx<'_>, parts: &[ObjectPart]) -> Result<String> {
    let defined = |parts: &[ObjectPart]| parts.iter().filter(|part| part.defines_key()).count();
    let before = leading_keys(parts, &[]);
    let (initial, slots, around, done) = match parts.get(before.len()) {
        Some(ObjectPart::Spread(source)) => {
            let done = before.len() + 1;
            let around = around(before, &parts[done..], defined);
            let mut operands: Vec<&Expr> = around.before.iter().map(|(_, value)| *value).collect();
            operands.push(source);
            let (object, slots) = rooting::with_operands_rooted(ctx, &operands, |ctx, values| {
                let (source, before) = values.split_last().expect("the source is an operand");
                Ok(emit_copy(ctx, None, before, source, &around))
            })?;
            (object, Some(slots), Some(around), done)
        }
        _ => {
            let count = defined(parts).to_string();
            let object = ctx
                .block()
                .call(I64, "js_object_alloc_plain", &[(I32, &count)]);
            (nanbox_pointer_inline(ctx.block(), &object), None, None, 0)
        }
    };
    rooting::with_rooted_accumulator(
        ctx,
        Repr::Boxed,
        &initial,
        true,
        |ctx, object| {
            let mut at = done;
            if let (Some(slots), Some(around)) = (slots, &around) {
                store_after(ctx, object, &slots, &around.after)?;
                at += around.after.len();
            }
            while let Some(part) = parts.get(at) {
                at += 1;
                match part {
                    ObjectPart::Define(key, value) => {
                        let value = lower_expr(ctx, value)?;
                        let key = key_value(ctx, key);
                        define(ctx, object, Arg::Plain(DOUBLE, &key), &value);
                    }
                    ObjectPart::Computed { key, value } => {
                        define_computed(ctx, object, key, value)?
                    }
                    ObjectPart::Spread(source) => {
                        let around = self::around(Vec::new(), &parts[at..], defined);
                        let source = lower_expr(ctx, source)?;
                        let prefix = object.read(ctx);
                        let (next, slots) = emit_copy(ctx, Some(&prefix), &[], &source, &around);
                        object.store(ctx, next);
                        store_after(ctx, object, &slots, &around.after)?;
                        at += around.after.len();
                    }
                }
            }
            Ok(())
        },
        |_ctx, value| Ok(value.to_string()),
    )
}

fn around<'a>(
    before: Vec<(&'a str, &'a Expr)>,
    rest: &'a [ObjectPart],
    defined: impl Fn(&[ObjectPart]) -> usize,
) -> Around<'a> {
    let after = leading_keys(rest, &[]);
    let room = defined(&rest[after.len()..]);
    Around {
        before,
        after,
        room,
    }
}

/// `[key]: value`: the key, its one ToPropertyKey (a `toString` or
/// `Symbol.toPrimitive` of the program runs here, before the value), the
/// value, then the definition. The property key, a string or a symbol, is
/// rooted across the value.
fn define_computed(
    ctx: &mut FnCtx<'_>,
    object: &RootedAcc,
    key: &Expr,
    value: &Expr,
) -> Result<()> {
    let key = lower_expr(ctx, key)?;
    let key = ctx.block().call(
        DOUBLE,
        "js_object_literal_to_property_key",
        &[(DOUBLE, &key)],
    );
    rooting::with_rooted_accumulator(
        ctx,
        Repr::Boxed,
        &key,
        true,
        |ctx, key| {
            let value = lower_expr(ctx, value)?;
            define(ctx, object, key.as_arg(), &value);
            Ok(())
        },
        |_ctx, _| Ok(()),
    )
}

fn define(ctx: &mut FnCtx<'_>, object: &RootedAcc, key: Arg<'_>, value: &str) {
    object.call(
        ctx,
        DOUBLE,
        "js_object_literal_define",
        &[key, Arg::Plain(DOUBLE, value)],
    );
}

fn key_value(ctx: &mut FnCtx<'_>, key: &str) -> String {
    let index = ctx.strings.intern(key);
    let global = format!("@{}", ctx.strings.entry(index).handle_global);
    ctx.block().load(DOUBLE, &global)
}

/// The slots of a copy's keys after the spread, and whether the emitted code
/// made it.
struct Slots {
    word: String,
    copied: String,
}

/// Evaluate the keys after a spread and store each value in the slot the copy
/// has for it.
fn store_after(
    ctx: &mut FnCtx<'_>,
    object: &RootedAcc,
    slots: &Slots,
    after: &[(&str, &Expr)],
) -> Result<()> {
    // A copy the emitted code made is young while nothing collects: its slots
    // owe no barrier until then (see [`COPY`]'s definition).
    let mut young = true;
    for (at, (key, value)) in after.iter().enumerate() {
        young &= !rooting::operand_may_collect(ctx, value);
        let value = lower_expr(ctx, value)?;
        let slot = ctx.block().lshr(I64, &slots.word, &(8 * at).to_string());
        let slot = ctx.block().and(I64, &slot, "255");
        let has_slot = if young {
            slots.copied.clone()
        } else {
            ctx.block().icmp_ne(I64, &slot, "255")
        };
        let (direct, direct_label) = block(ctx, "spread.store");
        let call = ctx.new_cold_block("spread.store_call");
        let call_label = ctx.block_label(call);
        let (stored, stored_label) = block(ctx, "spread.stored");
        ctx.block().cond_br(&has_slot, &direct_label, &call_label);
        ctx.current_block = direct;
        let unfinished = object.read(ctx);
        let bits = ctx.block().bitcast_double_to_i64(&unfinished);
        let handle = ctx.block().and(I64, &bits, crate::nanbox::POINTER_MASK_I64);
        let fields = fields_of(ctx, &unfinished);
        let address = ctx.block().gep(I64, &fields, &[(I64, &slot)]);
        if young {
            // GC_STORE_AUDIT(INIT): a slot of an unfinished nursery birth, with
            // no collection point since.
            ctx.block().store(DOUBLE, &value, &address);
        } else {
            let word = ctx.block().ptrtoint(&address, I64);
            super::emit_jsvalue_slot_store_pointer_tested(
                ctx,
                &address,
                &value,
                &handle,
                &handle,
                &word,
                true,
                "spread.after",
            );
        }
        ctx.block().br(&stored_label);
        ctx.current_block = call;
        let key = key_value(ctx, key);
        let slot = ctx.block().trunc(I64, &slot, I32);
        object.call_void(
            ctx,
            "js_object_literal_store",
            &[
                Arg::Plain(DOUBLE, &key),
                Arg::Plain(DOUBLE, &value),
                Arg::Plain(I32, &slot),
            ],
        );
        ctx.block().br(&stored_label);
        ctx.current_block = stored;
    }
    Ok(())
}

fn block(ctx: &mut FnCtx<'_>, name: &str) -> (usize, String) {
    let index = ctx.new_block(name);
    (index, ctx.block_label(index))
}

/// `body(at)` for every `at` in `from..to`.
fn for_each(ctx: &mut FnCtx<'_>, from: &str, to: &str, body: impl FnOnce(&mut FnCtx<'_>, &str)) {
    let before = ctx.block().label.clone();
    let (next_slot, next_label) = block(ctx, "spread.slot");
    let (done, done_label) = block(ctx, "spread.slots_done");
    let any = ctx.block().icmp_ult(I64, from, to);
    ctx.block().cond_br(&any, &next_label, &done_label);
    ctx.current_block = next_slot;
    let next = ctx.block().next_reg();
    let at = ctx
        .block()
        .phi(I64, &[(from, &before), (&next, &next_label)]);
    body(ctx, &at);
    ctx.block().emit_raw(format!("{next} = add i64 {at}, 1"));
    let more = ctx.block().icmp_ult(I64, &next, to);
    ctx.block().cond_br(&more, &next_label, &done_label);
    ctx.current_block = done;
}

/// The first field of the object `value` names.
fn fields_of(ctx: &mut FnCtx<'_>, value: &str) -> String {
    let form = crate::target_layout::HeaderForm::Meta;
    let header = crate::target_layout::object_slot_base_bytes(ctx.target_triple, form);
    let bits = ctx.block().bitcast_double_to_i64(value);
    let address = ctx.block().and(I64, &bits, crate::nanbox::POINTER_MASK_I64);
    let object = ctx.block().inttoptr(I64, &address);
    ctx.block().gep(I8, &object, &[(I64, &header.to_string())])
}

/// The copy of `source` after `prefix`, or after the values `before`.
fn emit_copy(
    ctx: &mut FnCtx<'_>,
    prefix: Option<&str>,
    before: &[String],
    source: &str,
    around: &Around<'_>,
) -> (String, Slots) {
    let mut packed = String::new();
    for (key, _) in around.before.iter().chain(&around.after) {
        packed.push_str(key);
        packed.push('\0');
    }
    let names = if packed.is_empty() {
        "null".to_string()
    } else {
        let index = ctx.strings.intern(&packed);
        format!("@{}", ctx.strings.entry(index).bytes_global)
    };
    let hash = packed
        .bytes()
        .fold(0xcbf2_9ce4_8422_2325_u64, |hash, byte| {
            (hash ^ u64::from(byte)).wrapping_mul(0x100_0000_01b3)
        });
    let counts = around.room.min(usize::from(u16::MAX)) as u64
        | (around.before.len() as u64) << 16
        | (around.after.len() as u64) << 24
        | (packed.len() as u64) << 32
        | (hash >> 48) << 48;
    let first_row = counts.wrapping_mul(crate::runtime_abi::SPREAD_STEP_HASH) >> 32;
    let counts = counts.to_string();
    let values = if before.is_empty() {
        "null".to_string()
    } else {
        ctx.func.alloca_entry_array(DOUBLE, before.len())
    };
    let slots = ctx.func.alloca_entry(I64);
    let undefined = double_literal(f64::from_bits(TAG_UNDEFINED));
    let in_place = in_place(ctx.target_triple);
    let runtime = |ctx: &mut FnCtx<'_>| {
        ctx.block().call(
            DOUBLE,
            "js_object_spread_keys",
            &[
                (DOUBLE, prefix.unwrap_or(&undefined)),
                (DOUBLE, source),
                (PTR, &names),
                (I64, &counts),
                (PTR, &values),
                (PTR, &slots),
            ],
        )
    };
    if !in_place {
        store_values(ctx, before, &values);
        let object = runtime(ctx);
        let word = ctx.block().load(I64, &slots);
        return (
            object,
            Slots {
                word,
                copied: "false".to_string(),
            },
        );
    }
    publish_copy(ctx);
    let state = crate::expr::load_inline_arena_state(ctx);
    let dir = crate::expr::agent_ptr::emit_agent_ptr_or(
        ctx,
        crate::runtime_abi::AGENT_PTR_SHAPE_DIR,
        "@PERRY_EMPTY_SHAPE_DIR",
    );
    let bits = ctx.block().bitcast_double_to_i64(source);
    let (ready, ready_label) = block(ctx, "spread.ready");
    // (the handle, the slots, the block it comes from) of each way here.
    let mut made: Vec<(String, String, String)> = Vec::new();
    let (first, layout) = match prefix {
        Some(prefix) => {
            let fields = fields_of(ctx, prefix);
            let word = ctx.block().gep(I8, &fields, &[(I64, "-12")]);
            (fields, ctx.block().load(I32, &word))
        }
        None => {
            let step = FirstStep {
                names: &names,
                counts: &counts,
                row: first_row,
            };
            made.push(emit_first(
                ctx,
                &bits,
                before,
                &dir,
                &step,
                &state,
                &ready_label,
            ));
            (values.clone(), "0".to_string())
        }
    };
    store_values(ctx, before, &values);
    let copy = ctx.block().call_gc_leaf(
        I64,
        COPY,
        &[
            (I64, &bits),
            (I32, &layout),
            (PTR, &first),
            (PTR, &dir),
            (PTR, &state),
            (PTR, &slots),
            (PTR, &names),
            (I64, &counts),
        ],
    );
    let copied = ctx.block().icmp_ne(I64, &copy, "0");
    let (known, known_label) = block(ctx, "spread.copied");
    let miss = ctx.new_cold_block("spread.runtime");
    let miss_label = ctx.block_label(miss);
    ctx.block().cond_br(&copied, &known_label, &miss_label);
    ctx.current_block = known;
    let word = ctx.block().load(I64, &slots);
    ctx.block().br(&ready_label);
    made.push((copy, word, known_label));
    ctx.current_block = miss;
    let slow = runtime(ctx);
    let slow_word = ctx.block().load(I64, &slots);
    let slow_bits = ctx.block().bitcast_double_to_i64(&slow);
    let slow_handle = ctx
        .block()
        .and(I64, &slow_bits, crate::nanbox::POINTER_MASK_I64);
    let slow_label = ctx.block().label.clone();
    ctx.block().br(&ready_label);
    ctx.current_block = ready;
    let from = |pick: fn(&(String, String, String)) -> &str, last: &str| -> Vec<(String, String)> {
        made.iter()
            .map(|way| (pick(way).to_string(), way.2.clone()))
            .chain([(last.to_string(), slow_label.clone())])
            .collect()
    };
    let phi = |ctx: &mut FnCtx<'_>, ty, from: Vec<(String, String)>| {
        let from: Vec<(&str, &str)> = from.iter().map(|(v, l)| (&**v, &**l)).collect();
        ctx.block().phi(ty, &from)
    };
    let handle = phi(ctx, I64, from(|way| &way.0, &slow_handle));
    let word = phi(ctx, I64, from(|way| &way.1, &slow_word));
    let copied = phi(ctx, I1, from(|_| "true", "false"));
    let object = nanbox_pointer_inline(ctx.block(), &handle);
    (object, Slots { word, copied })
}

fn store_values(ctx: &mut FnCtx<'_>, values: &[String], to: &str) {
    for (at, value) in values.iter().enumerate() {
        let slot = ctx.block().gep(DOUBLE, to, &[(I64, &at.to_string())]);
        ctx.block().store(DOUBLE, value, &slot);
    }
}

/// The static half of the step a spread without a prefix object takes.
struct FirstStep<'a> {
    names: &'a str,
    counts: &'a str,
    /// Its hash: the row it has in a table that is large enough.
    row: u64,
}

/// The copy of a source whose shape has the step in the row its hash names,
/// after the values `before`, in the nursery. Everything else goes on in the block this leaves
/// current; the copy goes to `ready`.
fn emit_first(
    ctx: &mut FnCtx<'_>,
    source: &str,
    before: &[String],
    dir: &str,
    step: &FirstStep<'_>,
    state: &str,
    ready: &str,
) -> (String, String, String) {
    let other = ctx.new_block("spread.other");
    let other_label = ctx.block_label(other);
    let check = |ctx: &mut FnCtx<'_>, holds: &str, name: &str| {
        let (next, next_label) = block(ctx, name);
        ctx.block().cond_br(holds, &next_label, &other_label);
        ctx.current_block = next;
    };
    let field = |ctx: &mut FnCtx<'_>, base: &str, offset: i64| {
        ctx.block().gep(I8, base, &[(I64, &offset.to_string())])
    };
    let tag = ctx.block().lshr(I64, source, "48");
    let tagged = ctx
        .block()
        .icmp_eq(I64, &tag, crate::nanbox::POINTER_TAG_TOP16_I64);
    check(ctx, &tagged, "spread.cell");
    let address = ctx
        .block()
        .and(I64, source, crate::nanbox::POINTER_MASK_I64);
    let object = ctx.block().inttoptr(I64, &address);
    let header = field(ctx, &object, -8);
    let header = ctx.block().load(I64, &header);
    let kind = ctx.block().and(I64, &header, &KIND_MASK.to_string());
    let ordinary = ctx.block().icmp_eq(I64, &kind, "2");
    check(ctx, &ordinary, "spread.layout");
    let layout = field(ctx, &object, 4);
    let layout = ctx.block().load(I32, &layout);
    let shadow = (crate::runtime_abi::LAYOUT_SHADOW_BIT as i32).to_string();
    let shadow = ctx.block().and(I32, &layout, &shadow);
    let whole = ctx.block().icmp_eq(I32, &shadow, "0");
    let index_mask = (crate::runtime_abi::LAYOUT_PROBE_INDEX_MASK as i32).to_string();
    let index = ctx.block().and(I32, &layout, &index_mask);
    let tag = (crate::runtime_abi::LAYOUT_TAG as i32).to_string();
    let index = ctx.block().sub(I32, &index, &tag);
    let index = ctx.block().zext(I32, &index, I64);
    let base_at = crate::runtime_abi::SHAPE_DIR_FLAT_BASE as i64;
    let records = field(ctx, dir, base_at);
    let records = ctx.block().load(PTR, &records);
    let count = field(ctx, dir, base_at + 8);
    let count = ctx.block().load(I64, &count);
    let inside = ctx.block().icmp_ult(I64, &index, &count);
    let both = ctx.block().and(I1, &whole, &inside);
    check(ctx, &both, "spread.record");
    let record_bytes = crate::runtime_abi::SHAPE_RECORD_SIZE.to_string();
    let offset = ctx.block().mul(I64, &index, &record_bytes);
    let record = ctx.block().gep(I8, &records, &[(I64, &offset)]);
    let extras = field(ctx, &record, RECORD_EXTRAS as i64);
    let extras = ctx.block().load(I64, &extras);
    // An odd word is no pointer, and bit 1 marks one into the program image.
    let odd = ctx.block().and(I64, &extras, "1");
    let even = ctx.block().icmp_eq(I64, &odd, "0");
    let some = ctx.block().icmp_ne(I64, &extras, "0");
    let both = ctx.block().and(I1, &even, &some);
    check(ctx, &both, "spread.extras");
    let extras = ctx.block().and(I64, &extras, "-4");
    let extras = ctx.block().inttoptr(I64, &extras);
    let steps = field(ctx, &extras, EXTRAS_STEPS as i64);
    let steps = ctx.block().load(PTR, &steps);
    let some = ctx.block().icmp_ne(PTR, &steps, "null");
    check(ctx, &some, "spread.steps");
    let owner = field(ctx, &steps, 16);
    let owner = ctx.block().load(I32, &owner);
    let owned = ctx.block().icmp_eq(I32, &owner, &layout);
    check(ctx, &owned, "spread.rows");
    let rows = ctx.block().load(PTR, &steps);
    let len = field(ctx, &steps, 8);
    let len = ctx.block().load(I64, &len);
    let mask = ctx.block().sub(I64, &len, "1");
    let at = ctx.block().and(I64, &mask, &step.row.to_string());
    let at = ctx.block().shl(I64, &at, "6");
    let row = ctx.block().gep(I8, &rows, &[(I64, &at)]);
    let row_names = ctx.block().load(PTR, &row);
    let same_names = ctx.block().icmp_eq(PTR, &row_names, step.names);
    let row_counts = field(ctx, &row, 8);
    let row_counts = ctx.block().load(I64, &row_counts);
    let same_counts = ctx.block().icmp_eq(I64, &row_counts, step.counts);
    let ends = field(ctx, &row, 16);
    let ends = ctx.block().load(I64, &ends);
    let prefix = ctx.block().trunc(I64, &ends, I32);
    let no_prefix = ctx.block().icmp_eq(I32, &prefix, "0");
    let facts = field(ctx, &row, 48);
    let facts = ctx.block().load(I32, &facts);
    let facts = ctx.block().zext(I32, &facts, I64);
    let checks = ctx.block().and(I64, &facts, &NOT_PLAIN.to_string());
    let plain = ctx.block().icmp_eq(I64, &checks, "0");
    let same = ctx.block().and(I1, &same_names, &same_counts);
    let same = ctx.block().and(I1, &same, &no_prefix);
    let same = ctx.block().and(I1, &same, &plain);
    let made = ctx.block().icmp_ne(I64, &facts, "0");
    let same = ctx.block().and(I1, &same, &made);
    check(ctx, &same, "spread.known");
    let byte = |ctx: &mut FnCtx<'_>, shift: u32| {
        let shifted = ctx.block().lshr(I64, &facts, &shift.to_string());
        ctx.block().and(I64, &shifted, "255")
    };
    let (count, base, width) = (byte(ctx, 0), byte(ctx, 8), byte(ctx, 16));
    let bytes = ctx.block().shl(I64, &width, "3");
    let size = ctx.block().add(I64, &bytes, "24");
    let arena = crate::target_layout::inline_arena_layout(ctx.target_triple);
    let (cursor_at, cursor) =
        super::inline_birth::arena_load(ctx.block(), &arena, state, arena.offset);
    let next = ctx.block().add(I64, &cursor, &size);
    let (_, limit) = super::inline_birth::arena_load(ctx.block(), &arena, state, arena.limit);
    let fits = ctx.block().icmp_ule(I64, &next, &limit);
    check(ctx, &fits, "spread.birth");
    super::inline_birth::arena_store(ctx.block(), &arena, &next, &cursor_at);
    let nursery = ctx.block().load(PTR, state);
    let raw = ctx.block().gep(I8, &nursery, &[(I64, &cursor)]);
    let size_word = ctx.block().shl(I64, &size, "32");
    let packed = ctx.block().or(I64, &size_word, &BORN.to_string());
    // GC_STORE_AUDIT(INIT): the header, class 0 and the layout word, and no
    // meta record.
    ctx.block().store(I64, &packed, &raw);
    let born = field(ctx, &raw, 8);
    // The target is the high half, class 0 the low one.
    ctx.block().store(I64, &ends, &born);
    let meta = field(ctx, &raw, 16);
    ctx.block().store(PTR, "null", &meta);
    let fields = field(ctx, &raw, 24);
    for (at, value) in before.iter().enumerate() {
        let slot = ctx.block().gep(DOUBLE, &fields, &[(I64, &at.to_string())]);
        // GC_STORE_AUDIT(INIT): an unpublished nursery birth.
        ctx.block().store(DOUBLE, value, &slot);
    }
    let from = field(ctx, &object, 16);
    let to = ctx.block().gep(I64, &fields, &[(I64, &base)]);
    for_each(ctx, "0", &count, |ctx, at| {
        let from = ctx.block().gep(I64, &from, &[(I64, at)]);
        let bits = ctx.block().load(I64, &from);
        let to = ctx.block().gep(I64, &to, &[(I64, at)]);
        // GC_STORE_AUDIT(INIT): as above.
        ctx.block().store(I64, &bits, &to);
    });
    let filled = ctx.block().add(I64, &base, &count);
    let own = before.len().to_string();
    let covers = ctx.block().icmp_ugt(I64, &filled, &own);
    let filled = ctx.block().select(I1, &covers, I64, &filled, &own);
    for_each(ctx, &filled, &width, |ctx, at| {
        let slot = ctx.block().gep(I64, &fields, &[(I64, at)]);
        // GC_STORE_AUDIT(INIT): a slot whose key is not evaluated yet, or no
        // key's.
        ctx.block().store(I64, TAG_UNDEFINED_I64, &slot);
    });
    let after = field(ctx, &row, 32);
    let after = ctx.block().load(I64, &after);
    let handle = ctx.block().ptrtoint(&born, I64);
    let end = ctx.block().label.clone();
    ctx.block().br(ready);
    ctx.current_block = other;
    (handle, after, end)
}

/// Can [`COPY`] run? It writes the 64-bit header words and the nursery cursor
/// that a literal's emitted birth writes.
fn in_place(target: &str) -> bool {
    super::inline_birth::eligible(target, 0) && !crate::target_layout::target_is_ilp32(target)
}

/// Define [`COPY`]: the handle of the finished copy, or 0. The source is an
/// object of the ordinary kind ([`KIND_MASK`]) whose shape has the step, and
/// the search ends at an empty row (`SpreadEdges`). The copy owes no
/// barrier: it is young, a marking cycle takes what it finds above a block's
/// TAMS as live, and the values stay reachable from the source until a store
/// logs them.
fn publish_copy(ctx: &mut FnCtx<'_>) {
    if ctx.pending_helpers.iter().any(|f| f.name == COPY) {
        return;
    }
    let mut f = LlFunction::new(
        COPY,
        I64,
        vec![
            (I64, "%source".into()),
            (I32, "%prefix_layout".into()),
            (PTR, "%prefix".into()),
            (PTR, "%dir".into()),
            (PTR, "%state".into()),
            (PTR, "%slots".into()),
            (PTR, "%names".into()),
            (I64, "%counts".into()),
        ],
    );
    f.set_gc_effects(ctx.func.gc_effects());
    f.linkage = "linkonce_odr".into();
    f.no_inline = true;
    let entry = f.create_block("entry");
    entry.emit_raw(format!(
        r#"
  %tag = lshr i64 %source, 48
  %tagged = icmp eq i64 %tag, 32765
  br i1 %tagged, label %cell, label %miss
cell:
  %address = and i64 %source, {pointer_mask}
  %object = inttoptr i64 %address to ptr
  %header_at = getelementptr i8, ptr %object, i64 -8
  %header = load i64, ptr %header_at
  %kind = and i64 %header, {kind_mask}
  %ordinary = icmp eq i64 %kind, 2
  br i1 %ordinary, label %layout, label %miss
layout:
  %layout_at = getelementptr i8, ptr %object, i64 4
  %source_layout = load i32, ptr %layout_at
  %index_word = and i32 %source_layout, {index_mask}
  %index_low = sub i32 %index_word, {layout_tag}
  %index = zext i32 %index_low to i64
  %records_at = getelementptr i8, ptr %dir, i64 {records_at}
  %records = load ptr, ptr %records_at
  %record_count_at = getelementptr i8, ptr %dir, i64 {record_count_at}
  %record_count = load i64, ptr %record_count_at
  %inside = icmp ult i64 %index, %record_count
  br i1 %inside, label %record_of, label %miss
record_of:
  %record_offset = mul i64 %index, {record_bytes}
  %record = getelementptr i8, ptr %records, i64 %record_offset
  %extras_at = getelementptr i8, ptr %record, i64 {record_extras}
  %extras_word = load i64, ptr %extras_at
  %extras_odd = and i64 %extras_word, 1
  %extras_even = icmp eq i64 %extras_odd, 0
  %extras_some = icmp ne i64 %extras_word, 0
  %extras_known = and i1 %extras_even, %extras_some
  br i1 %extras_known, label %extension, label %miss
extension:
  %extras_bits = and i64 %extras_word, -4
  %extras = inttoptr i64 %extras_bits to ptr
  %steps_at = getelementptr i8, ptr %extras, i64 {extras_steps}
  %steps = load ptr, ptr %steps_at
  %steps_some = icmp ne ptr %steps, null
  br i1 %steps_some, label %edges, label %miss
edges:
  %owner_at = getelementptr i8, ptr %steps, i64 16
  %owner = load i32, ptr %owner_at
  %whole_layout = and i32 %source_layout, {no_shadow}
  %owned = icmp eq i32 %owner, %whole_layout
  br i1 %owned, label %hashed, label %miss
hashed:
  %rows = load ptr, ptr %steps
  %len_at = getelementptr i8, ptr %steps, i64 8
  %len = load i64, ptr %len_at
  %mask = sub i64 %len, 1
  %prefix_word = zext i32 %prefix_layout to i64
  %step_word = xor i64 %counts, %prefix_word
  %product = mul i64 %step_word, {hash}
  %first = lshr i64 %product, 32
  br label %search
search:
  %at = phi i64 [ %first, %hashed ], [ %at_next, %other ]
  %row_index = and i64 %at, %mask
  %row_offset = shl i64 %row_index, 6
  %way = getelementptr i8, ptr %rows, i64 %row_offset
  %ends_at = getelementptr i8, ptr %way, i64 16
  %ends = load i64, ptr %ends_at
  %target_word = and i64 %ends, -4294967296
  %used = icmp ne i64 %target_word, 0
  br i1 %used, label %compare, label %miss
compare:
  %row_names = load ptr, ptr %way
  %same_names = icmp eq ptr %row_names, %names
  %row_counts_at = getelementptr i8, ptr %way, i64 8
  %row_counts = load i64, ptr %row_counts_at
  %same_counts = icmp eq i64 %row_counts, %counts
  %row_prefix = trunc i64 %ends to i32
  %same_prefix = icmp eq i32 %row_prefix, %prefix_layout
  %absent_at = getelementptr i8, ptr %way, i64 24
  %absent = load i64, ptr %absent_at
  %none_absent = icmp eq i64 %absent, 0
  %same_a = and i1 %same_names, %same_counts
  %same_b = and i1 %same_prefix, %none_absent
  %known = and i1 %same_a, %same_b
  br i1 %known, label %found, label %other
other:
  %at_next = add i64 %at, 1
  br label %search
found:
  %facts_at = getelementptr i8, ptr %way, i64 48
  %facts_word = load i32, ptr %facts_at
  %facts = zext i32 %facts_word to i64
  %made = icmp ne i32 %facts_word, 0
  br i1 %made, label %counted, label %miss
counted:
  %count = and i64 %facts, 127
  %base_bits = lshr i64 %facts, 8
  %base = and i64 %base_bits, 255
  %width_bits = lshr i64 %facts, 16
  %width = and i64 %width_bits, 255
  %prefix_count = lshr i64 %facts, 24
  %from = getelementptr i8, ptr %object, i64 16
  %shadowed = and i32 %source_layout, {shadow}
  %unshadowed = icmp eq i32 %shadowed, 0
  br i1 %unshadowed, label %keys, label %overflow
overflow:
  %source_meta_at = getelementptr i8, ptr %object, i64 8
  %source_meta = load ptr, ptr %source_meta_at
  %no_overflow = icmp eq ptr %source_meta, null
  br i1 %no_overflow, label %keys, label %miss
keys:
  %optional = and i64 %facts, {optional}
  %all_present = icmp eq i64 %optional, 0
  br i1 %all_present, label %room, label %present
present:
  %k = phi i64 [ 0, %keys ], [ %k_next, %present_next ]
  %k_from = getelementptr i64, ptr %from, i64 %k
  %k_bits = load i64, ptr %k_from
  %k_hole = icmp eq i64 %k_bits, {hole}
  br i1 %k_hole, label %miss, label %present_next
present_next:
  %k_next = add i64 %k, 1
  %k_more = icmp ult i64 %k_next, %count
  br i1 %k_more, label %present, label %room
room:
  %field_bytes = shl i64 %width, 3
  %size = add i64 %field_bytes, 24
  %cursor_at = getelementptr i8, ptr %state, i64 8
  %cursor = load i64, ptr %cursor_at
  %cursor_next = add i64 %cursor, %size
  %limit_at = getelementptr i8, ptr %state, i64 16
  %limit = load i64, ptr %limit_at
  %fits = icmp ule i64 %cursor_next, %limit
  br i1 %fits, label %birth, label %miss
birth:
  store i64 %cursor_next, ptr %cursor_at
  %nursery = load ptr, ptr %state
  %raw = getelementptr i8, ptr %nursery, i64 %cursor
  %size_word = shl i64 %size, 32
  %packed = or i64 %size_word, {born}
  ; GC_STORE_AUDIT(INIT): the header, class 0 and the layout word, and no meta record.
  store i64 %packed, ptr %raw
  %born = getelementptr i8, ptr %raw, i64 8
  store i64 %target_word, ptr %born
  %meta = getelementptr i8, ptr %raw, i64 16
  store ptr null, ptr %meta
  %fields = getelementptr i8, ptr %raw, i64 24
  %after_at = getelementptr i8, ptr %way, i64 32
  %after = load i64, ptr %after_at
  store i64 %after, ptr %slots
  %has_prefix = icmp ne i64 %prefix_count, 0
  br i1 %has_prefix, label %prefix_copy, label %source_kind
prefix_copy:
  %p = phi i64 [ 0, %birth ], [ %p_next, %prefix_copy ]
  %p_from = getelementptr i64, ptr %prefix, i64 %p
  %p_bits = load i64, ptr %p_from
  %p_to = getelementptr i64, ptr %fields, i64 %p
  ; GC_STORE_AUDIT(INIT): an unpublished nursery birth.
  store i64 %p_bits, ptr %p_to
  %p_next = add i64 %p, 1
  %p_more = icmp ult i64 %p_next, %prefix_count
  br i1 %p_more, label %prefix_copy, label %source_kind
source_kind:
  %in_order = icmp ne i64 %base, 255
  br i1 %in_order, label %order_start, label %map_start
order_start:
  %to = getelementptr i64, ptr %fields, i64 %base
  %order_any = icmp ne i64 %count, 0
  br i1 %order_any, label %order_copy, label %order_end
order_copy:
  %o = phi i64 [ 0, %order_start ], [ %o_next, %order_copy ]
  %o_from = getelementptr i64, ptr %from, i64 %o
  %o_bits = load i64, ptr %o_from
  %o_to = getelementptr i64, ptr %to, i64 %o
  ; GC_STORE_AUDIT(INIT): an unpublished nursery birth.
  store i64 %o_bits, ptr %o_to
  %o_next = add i64 %o, 1
  %o_more = icmp ult i64 %o_next, %count
  br i1 %o_more, label %order_copy, label %order_end
order_end:
  %order_filled = add i64 %base, %count
  %order_covers = icmp ugt i64 %order_filled, %prefix_count
  %filled = select i1 %order_covers, i64 %order_filled, i64 %prefix_count
  %slack_any = icmp ult i64 %filled, %width
  br i1 %slack_any, label %slack, label %done
slack:
  %s = phi i64 [ %filled, %order_end ], [ %s_next, %slack ]
  %s_to = getelementptr i64, ptr %fields, i64 %s
  ; GC_STORE_AUDIT(INIT): a slot whose key is not evaluated yet, or no key's.
  store i64 {undefined}, ptr %s_to
  %s_next = add i64 %s, 1
  %s_more = icmp ult i64 %s_next, %width
  br i1 %s_more, label %slack, label %done
map_start:
  %map_at = getelementptr i8, ptr %way, i64 40
  %map = load i64, ptr %map_at
  %clear_any = icmp ult i64 %prefix_count, %width
  br i1 %clear_any, label %clear, label %map_copy
clear:
  %c = phi i64 [ %prefix_count, %map_start ], [ %c_next, %clear ]
  %c_to = getelementptr i64, ptr %fields, i64 %c
  ; GC_STORE_AUDIT(INIT): as the slack above.
  store i64 {undefined}, ptr %c_to
  %c_next = add i64 %c, 1
  %c_more = icmp ult i64 %c_next, %width
  br i1 %c_more, label %clear, label %map_copy
map_copy:
  %m = phi i64 [ 0, %map_start ], [ 0, %clear ], [ %m_next, %map_copy ]
  %m_rest = phi i64 [ %map, %map_start ], [ %map, %clear ], [ %m_rest_next, %map_copy ]
  %m_from = getelementptr i64, ptr %from, i64 %m
  %m_bits = load i64, ptr %m_from
  %m_slot = and i64 %m_rest, 255
  %m_to = getelementptr i64, ptr %fields, i64 %m_slot
  ; GC_STORE_AUDIT(INIT): an unpublished nursery birth.
  store i64 %m_bits, ptr %m_to
  %m_rest_next = lshr i64 %m_rest, 8
  %m_next = add i64 %m, 1
  %m_more = icmp ult i64 %m_next, %count
  br i1 %m_more, label %map_copy, label %done
done:
  %handle = ptrtoint ptr %born to i64
  ret i64 %handle
miss:
  ret i64 0
"#,
        pointer_mask = crate::nanbox::POINTER_MASK_I64,
        kind_mask = KIND_MASK,
        index_mask = crate::runtime_abi::LAYOUT_PROBE_INDEX_MASK as i32,
        layout_tag = crate::runtime_abi::LAYOUT_TAG as i32,
        records_at = crate::runtime_abi::SHAPE_DIR_FLAT_BASE,
        record_count_at = crate::runtime_abi::SHAPE_DIR_FLAT_BASE + 8,
        record_bytes = crate::runtime_abi::SHAPE_RECORD_SIZE,
        record_extras = RECORD_EXTRAS,
        extras_steps = EXTRAS_STEPS,
        no_shadow = !crate::runtime_abi::LAYOUT_SHADOW_BIT as i32,
        shadow = crate::runtime_abi::LAYOUT_SHADOW_BIT as i32,
        hash = crate::runtime_abi::SPREAD_STEP_HASH as i64,
        born = BORN,
        optional = 1u64 << 7,
        hole = crate::nanbox::TAG_HOLE,
        undefined = TAG_UNDEFINED_I64,
    ));
    ctx.pending_helpers.push(f);
}
