//! The entry reads of the `for…of` index walk over a `Map` or a `Set`
//! (perry-hir's `map_set_delete_safe_for_of`), inline.
//!
//! A read admits the receiver on the facts the runtime's own resolver
//! establishes: a NaN-boxed heap pointer above the handle band whose header has
//! the collection's GC type and is not forwarded. The header and the buffer are
//! re-read every time, because the body may grow, squeeze or clear the
//! collection and a garbage collection may move it. Any other receiver (a
//! subclass instance, a plain object) takes the runtime helper.

use anyhow::Result;
use perry_hir::Expr;

use super::{unbox_to_i64, FnCtx};
use crate::nanbox::POINTER_TAG_TOP16_I64;
use crate::rooting;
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
    /// log2 of the bytes per entry.
    entry_shift: &'static str,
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
    entry_shift: "4",
    key_fn: "js_map_entry_key_raw_at",
    value_fn: Some("js_map_entry_value_raw_at"),
};

pub(crate) const SET: CollectionLayout = CollectionLayout {
    stem: "set",
    gc_type: GC_TYPE_SET,
    used: "24",
    entry_shift: "3",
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
                BUFFER_OFFSET,
                offset(buffer).to_string(),
                "{header}::{buffer}"
            );
        }
    }
}
