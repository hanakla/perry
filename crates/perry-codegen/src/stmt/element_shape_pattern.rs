//! `const { x, y } = rows[i]; sum += x + y`: the loop body of an object
//! pattern, spelled as the element-binding body the element-shape clone
//! matches (`element_shape_loop`, shape 2).
//!
//! The HIR binds the checked source and then one `const` per name:
//!
//! ```text
//! let d = requireObjectCoercible(rows[i])   ->   let d = rows[i]
//! let x = d.x; let y = d.y                  ->
//! sum = sum + (x + y)                       ->   sum = sum + (d.x + d.y)
//! ```
//!
//! Only the fast clone runs the rewritten body. It reads own data slots of an
//! element its residual check proves an object, so the coercibility check
//! holds, and a read gives the same value wherever it stands: no store and no
//! call runs between the pattern and the use. Any other element leaves for the
//! slow clone, which runs the body as written.
//!
//! KeyedBindingInitialization (ECMA-262 14.3.3.3) reads every name, used or
//! not. The clone proves an own data slot only for the keys it reads, and a
//! key it drops may name an inherited getter, so a pattern with an unused
//! name declines.

use perry_hir::{Expr, Stmt};

use crate::expr::FnCtx;

/// The value `requireObjectCoercible` checks, or `e` itself.
fn checked_source(e: &Expr) -> &Expr {
    match e {
        Expr::NativeMethodCall {
            module,
            class_name: None,
            object: None,
            method,
            args,
            ..
        } if module == "__perry_runtime" && method == "requireObjectCoercible" => {
            args.first().unwrap_or(e)
        }
        _ => e,
    }
}

/// The name and the read of `const name = source.key`, a binding that only
/// this iteration sees.
fn field_name<'a>(ctx: &FnCtx<'_>, stmt: &'a Stmt, source: u32) -> Option<(u32, &'a Expr)> {
    let Stmt::Let {
        id,
        mutable: false,
        init: Some(read @ Expr::PropertyGet { object, .. }),
        ..
    } = stmt
    else {
        return None;
    };
    let own = !ctx.boxed_vars.contains(id)
        && !ctx.module_globals.contains_key(id)
        && !ctx.closure_captures.contains_key(id);
    (own && matches!(object.as_ref(), Expr::LocalGet(from) if *from == source))
        .then_some((*id, read))
}

/// Puts each name's read in its place and counts it in `used`.
fn substitute(e: &mut Expr, names: &[(u32, &Expr)], used: &mut [bool]) {
    if let Expr::LocalGet(id) = e {
        if let Some(at) = names.iter().position(|(name, _)| name == id) {
            *e = names[at].1.clone();
            used[at] = true;
        }
        return;
    }
    perry_hir::walker::walk_expr_children_mut(e, &mut |child| substitute(child, names, used));
}

/// `body` without its leading pattern, or `None` when it starts with none.
pub(super) fn without_pattern(ctx: &FnCtx<'_>, body: &[Stmt]) -> Option<Vec<Stmt>> {
    let (first, rest) = body.split_first()?;
    let Stmt::Let {
        id: source,
        mutable: false,
        init: Some(init),
        ..
    } = first
    else {
        return None;
    };
    let element = checked_source(init);
    if !matches!(element, Expr::IndexGet { .. } | Expr::RegionOut { .. }) {
        return None;
    }
    let names: Vec<(u32, &Expr)> = rest
        .iter()
        .map_while(|stmt| field_name(ctx, stmt, *source))
        .collect();
    if names.is_empty() {
        return None;
    }
    let mut binding = first.clone();
    if let Stmt::Let { init, .. } = &mut binding {
        *init = Some(element.clone());
    }
    let mut out = vec![binding];
    let mut used = vec![false; names.len()];
    for stmt in &rest[names.len()..] {
        // The matcher admits accumulator statements only.
        let Stmt::Expr(Expr::LocalSet(id, value)) = stmt else {
            return None;
        };
        let mut value = value.clone();
        substitute(&mut value, &names, &mut used);
        out.push(Stmt::Expr(Expr::LocalSet(*id, value)));
    }
    used.iter().all(|&used| used).then_some(out)
}
