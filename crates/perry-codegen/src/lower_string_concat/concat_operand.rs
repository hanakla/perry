//! `ToString` of a direct operand of a string concatenation chain.
//!
//! The chain's runtime entry (`js_string_concat_parts`) writes a number's text
//! straight into the result, so building that text as a string value first is
//! waste. A coercion marked here ([`with_chain_operands`]) therefore answers a
//! number, like a string, with the operand itself. Every other value still
//! converts at its place in the evaluation order: user `toString` code runs
//! there, and a Symbol throws there.

use std::cell::RefCell;

use super::ChainPart;
use perry_hir::Expr;

thread_local! {
    /// Addresses of the marked coercions. Lowering borrows the operands for
    /// the whole of [`with_chain_operands`]' closure, so an address names one
    /// expression.
    static CHAIN_COERCIONS: RefCell<Vec<usize>> = const { RefCell::new(Vec::new()) };
}

fn address(e: &Expr) -> usize {
    std::ptr::from_ref(e).addr()
}

/// Run `lower`, the lowering of the chain operands `parts`, with each operand
/// that is a `ToString` coercion marked.
pub(crate) fn with_chain_operands<T>(parts: &[ChainPart<'_>], lower: impl FnOnce() -> T) -> T {
    let depth = CHAIN_COERCIONS.with_borrow_mut(|marks| {
        let depth = marks.len();
        marks.extend(
            parts
                .iter()
                .map(|part| part.expr)
                .filter(|e| matches!(e, Expr::StringCoerce(_) | Expr::TemplateStringCoerce(_)))
                .map(|e| address(e)),
        );
        depth
    });
    let out = lower();
    CHAIN_COERCIONS.with_borrow_mut(|marks| marks.truncate(depth));
    out
}

/// The coercion `e` is a direct operand of a chain being lowered.
pub(crate) fn is_chain_operand(e: &Expr) -> bool {
    CHAIN_COERCIONS.with_borrow(|marks| marks.contains(&address(e)))
}
