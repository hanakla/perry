//! A pattern over an array literal: `[x, y] = [y, x]`, `const [x = 1] = [a]`.
//!
//! No program can reach the array of such a literal, so its elements are
//! locals already (`perry_hir` `IteratorRecordPlan::literal`), evaluated
//! before any target. The HIR still asks whether the program changed array
//! iteration, and it runs the pattern in a `try` that closes the iterator. In
//! a program that can do neither, there is no iterator to close, and the body
//! of the `try` is lowered without the `try`. That holds for every target,
//! since what a target runs cannot reach the locals.

use perry_hir::{IteratorClose, Stmt};

use super::iterator_record::{let_init, runtime};
use super::*;

/// The record of a literal source that starts at `stmts[0]`, up to its `try`,
/// and the body of that `try`.
fn literal(stmts: &[Stmt]) -> Option<(&[Stmt], &[Stmt])> {
    let (_, entry) = let_init(stmts.first()?)?;
    if !runtime(entry, "arrayRecordNeedsIterator")?.is_empty() {
        return None;
    }
    // mode, source, index, payload, next, done. A pattern without a `try` of
    // its own puts a pull, or the close, before anything that follows it.
    let (head, rest) = stmts.split_at_checked(6)?;
    let (_, taken) = let_init(&head[3])?;
    runtime(taken, "arrayRecordPayload")?;
    match rest.first()? {
        Stmt::Try {
            body,
            forof_completion: Some(IteratorClose::Catch),
            ..
        } => Some((head, body)),
        _ => None,
    }
}

/// Lowers the record and the `try` that start at `stmts[0]`, if they are those
/// of a literal, and returns how many statements it took.
pub(super) fn try_lower(ctx: &mut FnCtx<'_>, stmts: &[Stmt]) -> Result<Option<usize>> {
    let Some((head, body)) = literal(stmts) else {
        return Ok(None);
    };
    // Check mode and the feedback builds observe the steps that this skips.
    if crate::expr::array_iteration_facts(&ctx.wpfacts) != 0
        || !ctx.wpfacts.array_iterator_close_unwritten.get()
        || crate::expr::typed_feedback_emission_enabled()
        || crate::verify_facts::enabled()
    {
        return Ok(None);
    }
    for stmt in head {
        lower_stmt(ctx, stmt)?;
    }
    lower_stmts(ctx, body)?;
    Ok(Some(head.len() + 1))
}
