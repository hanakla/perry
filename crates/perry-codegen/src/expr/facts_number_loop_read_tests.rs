//! `t += a[i & 7]` in the copies of a loop whose guard tested the elements.

use std::sync::Arc;

use crate::codegen::{ElisionFacts, ProgramFactsView};
use crate::{compile_module, CompileOptions};
use perry_hir::{Module, Stmt};

const SRC: &str = "export function masked(a: number[]): number {\n\
                   let t = 0;\n\
                   for (let i = 0; i < 1000; i++) t += a[i & 7];\n\
                   return t;\n\
                   }\n";
const CANONICAL_NAN: &str = "0x7FF8000000000000";

fn lower() -> Module {
    std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(|| {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(SRC, "flr.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "flr", "flr.ts").expect("lowers")
        })
        .expect("spawn")
        .join()
        .expect("lowering thread")
}

/// The blocks of `ir` whose label starts with `prefix`, one string each.
fn blocks(ir: &str, prefix: &str) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    let mut inside = false;
    for line in ir.lines() {
        if !line.starts_with(' ') && line.ends_with(':') {
            inside = line.starts_with(prefix);
            if inside {
                out.push(String::new());
            }
        }
        if inside {
            let block = out.last_mut().expect("a block is open");
            block.push_str(line);
            block.push('\n');
        }
    }
    out
}

#[test]
fn a_tested_element_is_added_without_a_nan_test() {
    let m = lower();
    let t = m.functions[0]
        .body
        .iter()
        .find_map(|s| match s {
            Stmt::Let { id, name, .. } if name == "t" => Some(*id),
            _ => None,
        })
        .expect("`t`");
    let mut elision = ElisionFacts::default();
    // SWC offsets are 1-based. `true`: the read may also yield `undefined`.
    let read = SRC.find("a[i & 7]").expect("the read") as u32 + 1;
    elision.number_element_reads.insert(read, true);
    elision.number_inputs.insert(t);
    let opts = CompileOptions {
        emit_ir_only: true,
        program_facts: ProgramFactsView {
            elision: Arc::new(elision),
            ..Default::default()
        },
        ..Default::default()
    };
    let ir = String::from_utf8(compile_module(&m, opts).expect("compiles")).expect("UTF-8");

    let fast = blocks(&ir, "for.packed_f64_range_fast");
    assert!(
        fast.iter().any(|b| b.contains("fadd double")),
        "the fast copies add:\n{ir}"
    );
    assert!(
        fast.iter().all(|b| !b.contains(CANONICAL_NAN)),
        "the guard tested the elements, so no sum can hold `undefined`:\n{ir}"
    );
    assert!(
        ir.contains(CANONICAL_NAN),
        "the ordinary copy still converts `undefined` to NaN:\n{ir}"
    );
}
