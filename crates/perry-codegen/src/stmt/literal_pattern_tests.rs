//! `[x, y] = [y, x]` (`literal_pattern.rs`): which programs close no iterator.

use std::sync::Arc;

use crate::codegen::{ElisionFacts, ProgramFactsView};
use crate::{compile_module, CompileOptions};
use perry_hir::Module;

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
