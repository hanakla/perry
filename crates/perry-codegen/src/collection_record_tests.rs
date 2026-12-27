use super::{BUFFER_OFFSET, MAP, SET};

use std::sync::Arc;

use crate::codegen::{ElisionFacts, ProgramFactsView};
use crate::{compile_module, CompileOptions};

/// IR of `src`, in a program that writes no member of array iteration.
fn ir(src: &str) -> String {
    let src = src.to_string();
    let module = std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(move || {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(&src, "cr.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "cr", "cr.ts").expect("lowers")
        })
        .expect("spawn")
        .join()
        .expect("lowering thread");
    let elision = ElisionFacts {
        array_iteration_unwritten: true.into(),
        array_iterator_close_unwritten: true.into(),
        ..Default::default()
    };
    let opts = CompileOptions {
        emit_ir_only: true,
        // The header offsets are LP64.
        target: Some("x86_64-unknown-linux-gnu".into()),
        program_facts: ProgramFactsView {
            elision: Arc::new(elision),
            ..Default::default()
        },
        ..Default::default()
    };
    let ir = String::from_utf8(compile_module(&module, opts).expect("compiles")).expect("UTF-8");
    crate::testing::verify_ir(&ir, "collection_record").unwrap();
    ir
}

fn has_block(ir: &str, name: &str) -> bool {
    ir.lines()
        .any(|l| l.starts_with(&format!("{name}.")) && l.trim_end().ends_with(':'))
}

/// Whether the loop asks the record's dispatcher for `operation`.
fn dispatches(ir: &str, operation: u32) -> bool {
    ir.lines().any(|l| {
        l.contains("call double @js_array_record_stack_dispatch(")
            && l.trim_end().ends_with(&format!("i32 {operation})"))
    })
}

#[test]
fn a_loop_over_an_untyped_source_steps_a_set_inline() {
    let f =
        ir("export function f(s: any): any { let t = 0; for (const v of s) t += v; return t; }\n");
    assert!(has_block(&f, "collection.set.live"), "{f}");
    // The pair of a Map entry is made by the dispatcher.
    assert!(!has_block(&f, "collection.map") && dispatches(&f, 6), "{f}");
}

#[test]
fn a_head_of_names_takes_the_entry_without_its_pair() {
    for head in ["[k, v]", "[k]", "[, v]", "[k, v = 1]", "[k, v, rest]"] {
        let f = ir(&format!(
            "export function f(m: any): any {{ let t = 0; for (const {head} of m) t += 1; return t; }}\n"
        ));
        assert!(has_block(&f, "collection.map.live"), "{head}: {f}");
        assert!(has_block(&f, "apattern.entry"), "{head}: {f}");
        assert!(dispatches(&f, 7) && !dispatches(&f, 6), "{head}: {f}");
        assert!(!dispatches(&f, 8), "{head}: {f}");
    }
}

#[test]
fn a_head_that_needs_the_pair_gets_it() {
    for head in [
        "e",
        "[k, ...v]",
        "[[k], v]",
        "[k, v = g()]",
        "{ length: k }",
    ] {
        let f = ir(&format!(
            "declare function g(): any;\nexport function f(m: any): any {{ let t = 0; for (const {head} of m) t += 1; return t; }}\n"
        ));
        assert!(!has_block(&f, "apattern.entry"), "{head}: {f}");
        assert!(dispatches(&f, 6) && !dispatches(&f, 7), "{head}: {f}");
    }
}

/// The LP64 offsets the runtime pins with `offset_of!(<header>, <field>) == N`.
#[test]
fn the_header_offsets_are_the_runtimes() {
    let map = include_str!("../../perry-runtime/src/map.rs");
    let set = include_str!("../../perry-runtime/src/set.rs");
    for (source, header, field, offset) in [
        (map, "MapHeader", "entries", BUFFER_OFFSET),
        (map, "MapHeader", "used", MAP.used),
        (map, "MapHeader", "compaction_epoch", MAP.epoch),
        (set, "SetHeader", "elements", BUFFER_OFFSET),
        (set, "SetHeader", "used", SET.used),
        (set, "SetHeader", "compaction_epoch", SET.epoch),
    ] {
        let pinned = format!("offset_of!({header}, {field}) == {offset})");
        assert!(source.contains(&pinned), "{pinned}");
    }
}
