//! `if (a[i] > m) m = a[i]` where the facts prove `m` a Number or `undefined`.

use std::sync::Arc;

use perry_hir::{Module, Stmt};

use crate::codegen::{ElisionFacts, ProgramFactsView};
use crate::{compile_module, CompileOptions};

const SRC: &str = "export function max(a: number[]): number {\n\
                   let m = -Infinity;\n\
                   for (let i = 0; i < 1000; i++) if (a[i] > m) m = a[i];\n\
                   return m;\n\
                   }\n";

fn lower() -> Module {
    std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(|| {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(SRC, "nua.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "nua", "nua.ts").expect("lowers")
        })
        .expect("spawn")
        .join()
        .expect("lowering thread")
}

#[test]
fn the_fast_copy_compares_the_accumulator_as_a_number() {
    let module = lower();
    let m = module.functions[0]
        .body
        .iter()
        .find_map(|s| match s {
            Stmt::Let { id, name, .. } if name == "m" => Some(*id),
            _ => None,
        })
        .expect("`m`");
    let mut elision = ElisionFacts::default();
    elision.undef_number_inputs.insert(m);
    // SWC offsets are 1-based. `true`: the read may also yield `undefined`.
    for (i, _) in SRC.match_indices("a[i]") {
        elision.number_element_reads.insert(i as u32 + 1, true);
    }
    let opts = CompileOptions {
        emit_ir_only: true,
        program_facts: ProgramFactsView {
            elision: Arc::new(elision),
            ..Default::default()
        },
        ..Default::default()
    };
    let ir = String::from_utf8(compile_module(&module, opts).expect("compiles")).expect("UTF-8");

    let lines = |wanted: &dyn Fn(&str) -> bool| ir.lines().filter(|l| wanted(l)).count();
    assert!(
        lines(&|l| l.starts_with("for.packed_f64_range_fast.body")) > 0,
        "the loop has a fast copy:\n{ir}"
    );
    assert_eq!(
        lines(&|l| l.contains(" call ") && l.contains("@js_rel_gt(")),
        lines(&|l| l.starts_with("for.packed_f64_range_slow.body")),
        "only the ordinary copy compares through the runtime:\n{ir}"
    );
}
