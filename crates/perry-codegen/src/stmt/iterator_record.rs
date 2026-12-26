//! The parts of an iterator record that a pattern's lowering recognizes. The
//! HIR (`perry_hir` `iterator_record`, `destructuring`) emits them.

use perry_hir::{CompareOp, Expr, IteratorClose, Stmt};

/// The arguments of `e`, if it calls the record function `name`.
pub(super) fn runtime<'a>(e: &'a Expr, name: &str) -> Option<&'a [Expr]> {
    match e {
        Expr::NativeMethodCall {
            module,
            class_name: None,
            object: None,
            method,
            args,
            ..
        } if module == "__perry_runtime" && method == name => Some(args),
        _ => None,
    }
}

pub(super) fn let_init(s: &Stmt) -> Option<(u32, &Expr)> {
    match s {
        Stmt::Let {
            id, init: Some(e), ..
        } => Some((*id, e)),
        _ => None,
    }
}

/// `local == true`.
pub(super) fn is_set(e: &Expr, local: u32) -> bool {
    matches!(e, Expr::Compare { op: CompareOp::Eq, left, right, .. }
        if matches!(left.as_ref(), Expr::LocalGet(id) if *id == local)
            && matches!(right.as_ref(), Expr::Bool(true)))
}

/// The body of `stmt`, if it is the `try` that closes the iterator of an array
/// pattern. With no iterator to close, the `try` does nothing.
pub(super) fn guarded_body(stmt: &Stmt) -> Option<&[Stmt]> {
    match stmt {
        Stmt::Try {
            body,
            forof_completion: Some(IteratorClose::Catch),
            ..
        } => Some(body),
        _ => None,
    }
}
