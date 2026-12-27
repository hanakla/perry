//! Codegen uses the value it knows for a `const` without reading the variable
//! (`tdz_module_check::lower_read_of_known_local`). The read is emitted for a
//! variable whose declaration may not have run, and for no other.

use std::sync::Arc;

use crate::codegen::{ElisionFacts, ProgramFactsView};
use crate::{compile_module, CompileOptions};
use perry_hir::{Module, Stmt};

fn lower(src: &str) -> Module {
    let src = src.to_string();
    std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(move || {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(&src, "kr.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "kr", "kr.ts").expect("lowers")
        })
        .expect("spawn")
        .join()
        .expect("lowering thread")
}

/// The checked reads of a variable in the IR of `test`, where every `SIZES`
/// is an array of the constant numbers 10 and 20.
fn checked_reads(src: &str) -> usize {
    let module = lower(src);
    let mut elision = ElisionFacts::default();
    perry_hir::tdz_check::for_each_module_stmt_list(&module, &mut |list| {
        for stmt in list {
            if let Stmt::Let { id, name, .. } = stmt {
                if name == "SIZES" {
                    let numbers = [10.0f64, 20.0].map(f64::to_bits).to_vec();
                    elision.const_arrays.insert(*id, numbers);
                }
            }
        }
    });
    let opts = CompileOptions {
        emit_ir_only: true,
        program_facts: ProgramFactsView {
            elision: Arc::new(elision),
            ..Default::default()
        },
        ..Default::default()
    };
    let ir = String::from_utf8(compile_module(&module, opts).expect("fixture compiles"))
        .expect("UTF-8 IR");
    let at = ir
        .find("__test(")
        .and_then(|i| ir[..i].rfind("define "))
        .unwrap_or_else(|| panic!("no function test in\n{ir}"));
    let end = ir[at..].find("\n}\n").map_or(ir.len(), |e| at + e);
    ir[at..end]
        .lines()
        .filter(|l| l.contains("@js_box_get_bits") && l.contains("_named("))
        .count()
}

/// `(declaration, use)` of each value that codegen knows.
const USES: [(&str, &str); 5] = [
    ("const f = add;", "return f(1, 2);"),
    ("const f: any = add;", "return f(...o);"),
    ("const KEY = 'name';", "o[KEY] = 1; return o;"),
    ("const KEY = 'name';", "[o[KEY]] = [1]; return o;"),
    ("const SIZES = [10, 20];", "return SIZES[1];"),
];
const ADD: &str = "function add(a: any, b: any) { return a; }\n";

#[test]
fn a_known_const_that_a_later_case_uses_is_read() {
    for (declaration, used) in USES {
        let src = format!(
            "{ADD}export function test(op: number, o: any) {{\n\
               switch (op) {{ case 0: {declaration} return 0; default: {used} }}\n\
             }}\n"
        );
        assert!(checked_reads(&src) >= 1, "{src}");
    }
}

#[test]
fn a_known_const_whose_declaration_has_run_is_not_read() {
    for (declaration, used) in USES {
        let src =
            format!("{ADD}export function test(op: number, o: any) {{ {declaration} {used} }}\n");
        assert_eq!(checked_reads(&src), 0, "{src}");
    }
}
