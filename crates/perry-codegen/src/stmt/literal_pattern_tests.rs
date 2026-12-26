//! `[x, y] = [y, x]` (`literal_pattern.rs`): which programs close no iterator.

use std::sync::Arc;

use crate::codegen::{ElisionFacts, ProgramFactsView};
use crate::{compile_module, CompileOptions};
use perry_hir::{Expr, Module, Stmt};

/// IR of `src`, in a program that can (`closes`) or cannot give the array
/// iterator a `return`.
fn ir(src: &str, closes: bool) -> String {
    ir_of(&lowered(src), closes)
}

fn lowered(src: &str) -> Module {
    let src = src.to_string();
    std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(move || {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(&src, "lp.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "lp", "lp.ts").expect("lowers")
        })
        .expect("spawn")
        .join()
        .expect("lowering thread")
}

fn ir_of(module: &Module, closes: bool) -> String {
    let elision = ElisionFacts {
        array_iteration_unwritten: true.into(),
        array_iterator_close_unwritten: (!closes).into(),
        ..Default::default()
    };
    let opts = CompileOptions {
        emit_ir_only: true,
        program_facts: ProgramFactsView {
            elision: Arc::new(elision),
            ..Default::default()
        },
        ..Default::default()
    };
    String::from_utf8(compile_module(module, opts).expect("compiles")).expect("UTF-8 IR")
}

#[test]
fn a_literal_source_needs_no_handler() {
    for body in [
        "[a, b] = [b, a]; return a;",
        "const o = [a, b]; [o[0], o[1]] = [o[1], o[0]]; return o;",
        "const [x = 1, y] = [a, b]; return x + y;",
    ] {
        let src = format!("export function f(a: any, b: any): any {{ {body} }}\n");
        let f = ir(&src, false);
        assert!(!f.contains("landingpad"), "{body}\n{f}");
        assert!(
            !f.contains("call i32 @js_array_record_literal_needs_iterator("),
            "{body}\n{f}"
        );
        // An iterator with a `return` has to be closed.
        assert!(ir(&src, true).contains("landingpad"), "{body}");
    }
}

/// The `catch` has the shape that inlining a `finally` gives it: an `if` whose
/// branches both throw again. Without one of the throws the `try` stays.
#[test]
fn a_catch_that_does_not_throw_again_keeps_its_try() {
    let src = "export function f(a: any, b: any): any { [a, b] = [b, a]; return a; }\n";
    let mut module = lowered(src);
    assert!(!ir_of(&module, false).contains("landingpad"));
    let catch = module.functions[0].body.iter_mut().find_map(|s| match s {
        Stmt::Try { catch, .. } => catch.as_mut(),
        _ => None,
    });
    let body = &mut catch.expect("the pattern has a catch").body;
    let otherwise = std::mem::take(body);
    let rethrow = otherwise.last().cloned().expect("the catch throws again");
    assert!(matches!(rethrow, Stmt::Throw(_)));
    body.push(Stmt::If {
        condition: Expr::Bool(false),
        then_branch: vec![rethrow],
        else_branch: Some(otherwise),
    });
    assert!(!ir_of(&module, false).contains("landingpad"));
    let catch = module.functions[0].body.iter_mut().find_map(|s| match s {
        Stmt::Try { catch, .. } => catch.as_mut(),
        _ => None,
    });
    let Some(Stmt::If { then_branch, .. }) = catch.unwrap().body.last_mut() else {
        unreachable!()
    };
    then_branch.clear();
    assert!(ir_of(&module, false).contains("landingpad"));
}
