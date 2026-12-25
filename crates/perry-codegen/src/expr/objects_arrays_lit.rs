//! Object/Array literals + spread.
//!
//! Extracted from `expr/mod.rs` to keep that file under the 2000-line cap.
//! Pure mechanical move — match arm bodies are verbatim copies, called from
//! `lower_expr`'s outer dispatch.
//!
//! # Layer 1 migrated module (#7615, slice 3)
//!
//! Nothing here names `expr::temp_root`. The spread-literal accumulator — the
//! canonical shape [`crate::rooting::with_rooted_accumulator`] exists for —
//! goes through that combinator; `crate::rooting::migration_ledger` fails the
//! build if this module reaches back into the raw API.
//!
//! The other three arms delegate ([`lower_object_literal`],
//! [`lower_array_literal`]) or lower a single operand that the very next
//! instruction consumes, which is the template module's rule (`expr/url_main.rs`,
//! #7617): with nothing lowered after the operand there is no window, and
//! `operand_protection` would answer `Reuse`.
//!
//! ## What the migration found here
//!
//! Nothing new. #7280 rooted this accumulator by hand and did it correctly —
//! push before the first element, re-read before every append, **republish the
//! append's return value** (the address legitimately changes), read once below
//! the last append and release above nothing. The migration is therefore a
//! *translation*, and its IR is byte-identical; claiming it as a closed hazard
//! would be the overclaim slices 1a/1b warned about. What it buys is that the
//! republish can no longer be forgotten (`advance` fuses it to the call) and
//! that the release cannot become branch-conditional — #7462's shape, which
//! shipped in a sibling arm.

use anyhow::Result;
use perry_hir::Expr;

use crate::rooting::{self, Arg, Repr};
use crate::types::{DOUBLE, I32, I64, PTR};

use super::{lower_array_literal, lower_expr, lower_object_literal, nanbox_pointer_inline, FnCtx};

/// Slots to reserve for `elements` of an array literal. A spread's count is
/// known only when it runs, so it gets what the smallest array holds: a short
/// operand then needs no growth.
fn room_for(elements: &[perry_hir::ArrayElement]) -> u32 {
    let slots = |element: &perry_hir::ArrayElement| match element {
        perry_hir::ArrayElement::Spread(_) => perry_abi::MIN_ARRAY_CAPACITY,
        _ => 1,
    };
    elements.iter().map(slots).sum()
}

/// The most values [`lower_spread_birth`] stages in the frame.
const MAX_BIRTH_VALUES: usize = 16;

/// Can nothing tell whether `element`, a value after a spread, is evaluated
/// before that spread's iteration?
fn evaluates_early(ctx: &FnCtx<'_>, element: &perry_hir::ArrayElement) -> bool {
    let perry_hir::ArrayElement::Expr(e) = element else {
        return false;
    };
    !super::method_site::args_may_observe_lookup(ctx, std::slice::from_ref(e))
        && !super::method_site::writes_or_throws(e)
}

/// The array `[...lead, ...source, ...trail]` with room for `extra` more, in
/// one call. `lead` and `trail` are plain values; `trail` evaluates early.
fn lower_spread_birth(
    ctx: &mut FnCtx<'_>,
    lead: &[perry_hir::ArrayElement],
    source: &Expr,
    trail: &[perry_hir::ArrayElement],
    extra: u32,
) -> Result<String> {
    fn value(element: &perry_hir::ArrayElement) -> &Expr {
        match element {
            perry_hir::ArrayElement::Expr(e) | perry_hir::ArrayElement::Spread(e) => e,
            perry_hir::ArrayElement::Hole => unreachable!("a hole is no plain value"),
        }
    }
    let operands: Vec<&Expr> = lead
        .iter()
        .map(value)
        .chain(std::iter::once(source))
        .chain(trail.iter().map(value))
        .collect();
    rooting::with_operands_rooted(ctx, &operands, |ctx, lowered| {
        let count = lead.len() + trail.len();
        // The call reads the buffer before anything can collect.
        let values = if count == 0 {
            "null".to_string()
        } else {
            let buffer = ctx.func.alloca_entry_array(DOUBLE, count);
            let staged = lowered[..lead.len()]
                .iter()
                .chain(&lowered[lead.len() + 1..]);
            for (i, value) in staged.enumerate() {
                let slot = ctx.block().gep(DOUBLE, &buffer, &[(I64, &i.to_string())]);
                ctx.block().store(DOUBLE, value, &slot);
            }
            buffer
        };
        Ok(ctx.block().call(
            I64,
            "js_array_spread_literal",
            &[
                (PTR, &values),
                (I32, &lead.len().to_string()),
                (I32, &trail.len().to_string()),
                (DOUBLE, &lowered[lead.len()]),
                (I32, &extra.to_string()),
            ],
        ))
    })
}

pub(crate) fn lower(ctx: &mut FnCtx<'_>, expr: &Expr) -> Result<String> {
    match expr {
        Expr::Object(props) => {
            if ctx.fixed_generator_state
                && props.len() == 2
                && props[0].0 == "value"
                && props[1].0 == "done"
            {
                if let Expr::Bool(done) = props[1].1 {
                    let value = lower_expr(ctx, &props[0].1)?;
                    return Ok(ctx.block().call(
                        DOUBLE,
                        "js_generator_result",
                        &[(DOUBLE, &value), (I32, if done { "1" } else { "0" })],
                    ));
                }
            }
            lower_object_literal(ctx, props)
        }

        // -------- Arrays (Phase B.3) --------
        // `[a, b, c]` literal: allocate via js_array_alloc(N), then
        // sequentially push each element. js_array_push_f64 may return a
        // new pointer if it had to realloc, so we thread the pointer
        // through each push. Final pointer is NaN-boxed via js_nanbox_pointer
        // (POINTER_TAG, not STRING_TAG).
        Expr::Array(elements, _) => lower_array_literal(ctx, elements),

        // `[a, ...b, c]` literal with spread elements. Spread operands go
        // through the runtime iterator materializer so `GetIterator` errors
        // and iterator value/getter order match JavaScript semantics.
        Expr::ArraySpread(elements) => {
            use perry_hir::ArrayElement;
            if let [ArrayElement::Spread(e)] = elements.as_slice() {
                let src_box = lower_expr(ctx, e)?;
                let cloned =
                    ctx.block()
                        .call(I64, "js_array_clone_for_spread", &[(DOUBLE, &src_box)]);
                return Ok(nanbox_pointer_inline(ctx.block(), &cloned));
            }
            // #7280: unlike `lower_array_literal` — which lowers every element
            // FIRST (each into a temp root) and only then allocates — this path
            // allocates the accumulator UP FRONT and lowers the elements into
            // it. The half-built array is therefore live across every element
            // expression, and for a spread literal those are arbitrary user
            // code: `[a, ...gen(), b]` runs an iterator protocol between two
            // pushes. It is live across the lowering's OWN calls too —
            // `js_array_push_f64`, `js_array_push_hole` and
            // `js_array_spread_append` all allocate.
            //
            // Threading `current_arr` through each call's RETURN value already
            // handles REALLOCATION (`js_array_push_f64` hands back a new
            // pointer when it grows). It does nothing for RELOCATION: nothing
            // rooted the accumulator, so a minor between two elements finds an
            // array reachable from no root at all — it is reclaimed, not merely
            // moved, and the remaining appends write into recycled memory.
            // 29 of the 77 fatal moving stale uses on the #7280 reproducer are
            // this shape.
            //
            // `RootedAcc::advance` rather than a fixed slot that is only
            // re-read: the accumulator's address legitimately CHANGES on every
            // append, so the slot must be rewritten, not just re-read. Same
            // contract as the string-concat accumulator (#6971), and the reason
            // `advance` exists — it fuses "call the helper" to "publish what it
            // handed back", so the republish is not a statement a later edit can
            // drop.
            //
            // The first spread is the birth itself, together with the values
            // around it: the array is born with all of them.
            let lead = elements
                .iter()
                .take_while(|e| matches!(e, ArrayElement::Expr(_)))
                .count();
            let (current_arr, rest) = match &elements[lead..] {
                [ArrayElement::Spread(source), after @ ..] if lead <= MAX_BIRTH_VALUES => {
                    let trail = after
                        .iter()
                        .take(MAX_BIRTH_VALUES - lead)
                        .take_while(|e| evaluates_early(ctx, e))
                        .count();
                    let (trailing, rest) = after.split_at(trail);
                    let born = lower_spread_birth(
                        ctx,
                        &elements[..lead],
                        source,
                        trailing,
                        room_for(rest),
                    )?;
                    if rest.is_empty() {
                        return Ok(nanbox_pointer_inline(ctx.block(), &born));
                    }
                    (born, rest)
                }
                _ => {
                    let cap = room_for(elements).to_string();
                    let born = ctx.block().call(I64, "js_array_alloc", &[(I32, &cap)]);
                    (born, elements.as_slice())
                }
            };
            // `protect` is STATED, not derived from the elements. Two of the
            // three appends can re-enter user code on their own —
            // `js_array_spread_append` runs the iterator protocol, and a
            // spread literal always has at least one — so deriving the window
            // from the element expressions would answer *false* for
            // `[...a, ...b]` over two plain locals and drop the root at the one
            // site that provably needs it. `any_operand_may_collect` is the
            // right predicate for an operand group, not for a window whose
            // collection points are the lowering's own emitted calls
            // (`with_operands_rooted_across_call` makes the same argument).
            rooting::with_rooted_accumulator(
                ctx,
                Repr::Ptr,
                &current_arr,
                true,
                |ctx, acc| {
                    for elem in rest {
                        match elem {
                            ArrayElement::Expr(e) => {
                                let v = lower_expr(ctx, e)?;
                                acc.advance(
                                    ctx,
                                    "js_array_literal_push",
                                    &[Arg::Plain(DOUBLE, &v)],
                                );
                            }
                            ArrayElement::Hole => {
                                acc.advance(ctx, "js_array_push_hole", &[]);
                            }
                            ArrayElement::Spread(e) => {
                                let src_box = lower_expr(ctx, e)?;
                                acc.advance(
                                    ctx,
                                    "js_array_spread_append",
                                    &[Arg::Plain(DOUBLE, &src_box)],
                                );
                            }
                        }
                    }
                    Ok(())
                },
                |ctx, current_arr| Ok(nanbox_pointer_inline(ctx.block(), current_arr)),
            )
        }

        // `arr[i]` index access. INLINE FAST PATH for typed-Number arrays:
        // skip the runtime function call, do the address arithmetic
        // directly. The ArrayHeader layout is `{ length: u32, capacity:
        // u32, elements: [f64; N] }` — elements start at offset 8.
        //
        // Equivalent to:
        //   element_ptr = arr_ptr + 8 + idx*8
        //   load double, ptr element_ptr
        //
        // Saves a function call (~5-10 ns) per access. For
        // bench_array_ops with ~400K reads per iteration this is a
        // major performance win.
        _ => unreachable!("expr/mod.rs dispatched a variant not handled by this submodule"),
    }
}
