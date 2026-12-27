//! A store whose key is a `const` string is a store by name. The key is still
//! read where its declaration may not have run (`proxy_reflect::
//! value_after_static_key`).

use crate::{compile_module, CompileOptions};

/// The reads of a variable that throw while its declaration has not run.
fn throwing_reads(statements: &str) -> usize {
    let src = format!("export function test(op: number, o: any) {{ {statements} }}\n");
    let module = std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(move || {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(&src, "ck.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "ck", "ck.ts").expect("lowers")
        })
        .expect("spawn")
        .join()
        .expect("lowering thread");
    let opts = CompileOptions {
        emit_ir_only: true,
        ..Default::default()
    };
    String::from_utf8(compile_module(&module, opts).expect("fixture compiles"))
        .expect("UTF-8 IR")
        .lines()
        .filter(|l| l.contains(" call i64 @js_box_get_bits") && l.contains("_named("))
        .count()
}

#[test]
fn a_store_by_a_constant_key_reads_it_only_where_the_read_can_throw() {
    for store in ["o[KEY] = 1;", "for (o[KEY] of [1, 2]);"] {
        let skipped =
            format!("switch (op) {{ case 0: const KEY = 'name'; break; default: {store} }}");
        assert!(throwing_reads(&skipped) > 0, "{store}");
        let declared = format!("const KEY = 'name'; {store}");
        assert_eq!(throwing_reads(&declared), 0, "{store}");
    }
}
