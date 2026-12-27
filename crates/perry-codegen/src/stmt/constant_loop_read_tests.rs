//! A loop copy that uses the value of a `const` without a read of it is for a
//! `const` whose declaration has run. Where the read can throw, the loop
//! keeps the code that reads.

use std::sync::Arc;

use crate::codegen::{
    ElisionFacts, FactsBody, FactsNumericExpr, FactsNumericFunction, ProgramFactsView,
};
use crate::{compile_module, CompileOptions};
use perry_hir::{BinaryOp, Expr, Module, Stmt};

const TYPES: &str = "type Item = { x: number };\n\
    function double(value: number): number { return value * 2; }\n";

fn lower(src: String) -> Module {
    std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(move || {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(&src, "lc.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "lc", "lc.ts").expect("lowers")
        })
        .expect("spawn")
        .join()
        .expect("lowering thread")
}

/// The IR of a function with `statements`, where every variable `f` holds
/// `double`.
fn ir(statements: &str) -> String {
    let module = lower(format!(
        "{TYPES}export function test(op: number, items: Item[], a: Float64Array, b: Float64Array) {{\n\
           let sum = 0;\n{statements}\nreturn sum;\n}}\n"
    ));
    let double = module
        .functions
        .iter()
        .find(|f| f.name == "double")
        .expect("double");
    let value = double.params[0].id;
    let mut elision = ElisionFacts::default();
    let twice = Expr::Binary {
        byte_offset: 0,
        op: BinaryOp::Mul,
        left: Box::new(Expr::LocalGet(value)),
        right: Box::new(Expr::Number(2.0)),
    };
    elision.numeric_functions.insert(
        double.id,
        FactsNumericFunction {
            params: vec![value],
            expression: FactsNumericExpr::from_hir(&twice).expect("a numeric body"),
        },
    );
    perry_hir::tdz_check::for_each_module_stmt_list(&module, &mut |list| {
        for stmt in list {
            match stmt {
                Stmt::Let { id, name, .. } if name == "f" => {
                    let body = FactsBody {
                        func_id: double.id,
                        closure: false,
                        params: 1,
                    };
                    elision.local_bodies.insert(*id, vec![body]);
                }
                _ => {}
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
    String::from_utf8(compile_module(&module, opts).expect("fixture compiles")).expect("UTF-8 IR")
}

#[test]
fn a_loop_copy_without_the_read_needs_a_constant_whose_declaration_has_run() {
    for (declaration, used, copy) in [
        (
            "const ROUNDS = 50;",
            "for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < 256; i++) { const o = items[i]; o.x = r + i; }",
            "object_array_write.loop.fast",
        ),
        (
            "const WIDTH = 8;",
            "for (let i = 0; i < 8; i++) { for (let j = 0; j < WIDTH; j++) { sum += a[i * 8 + j]; } }",
            "indexed.owner.fast",
        ),
        (
            "const f = double;",
            "for (let i = 0; i < 64; i++) { b[i] = f(a[i]); }",
            "indexed.owner.fast",
        ),
    ] {
        let declared = ir(&format!("{declaration} {used}"));
        assert!(declared.contains(copy), "{used}\n{declared}");
        let skipped = ir(&format!(
            "switch (op) {{ case 0: {declaration} break; default: {used} }}"
        ));
        assert!(!skipped.contains(copy), "{used}\n{skipped}");
    }
}
