//! `const { x, y } = rows[i]` in a loop (`element_shape_pattern.rs`): which
//! patterns reach the element-shape clone.

use crate::{compile_module, CompileOptions};

/// IR of a loop over `rows: any` whose body is `body`.
fn ir(body: &str) -> String {
    let src = format!(
        "export function f(rows: any): any {{ let t = 0; \
         for (let i = 0; i < rows.length; i++) {{ {body} }} return t; }}\n"
    );
    let module = std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(move || {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(&src, "p.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "p", "p.ts").expect("lowers")
        })
        .expect("spawn")
        .join()
        .expect("lowering thread");
    let opts = CompileOptions {
        emit_ir_only: true,
        ..Default::default()
    };
    String::from_utf8(compile_module(&module, opts).expect("compiles")).expect("UTF-8 IR")
}

/// The preheader enters the clone (it leaves for the slow loop
/// unconditionally when the clone holds a call).
fn enters_clone(ir: &str) -> bool {
    ir.lines()
        .any(|l| l.contains("br i1") && l.contains("label %element_shape.loop.fast.preheader"))
}

#[test]
fn a_pattern_of_plain_names_enters_the_clone() {
    for body in [
        "const { x, y } = rows[i]; t += x + y;",
        "const { x, y } = rows[i]; t += x; t += y;",
        "const r = rows[i]; const x = r.x; t += x + r.y;",
    ] {
        let f = ir(body);
        assert!(enters_clone(&f), "{body}\n{f}");
    }
}

#[test]
fn a_pattern_with_a_default_or_an_unused_name_declines() {
    for body in [
        "const { x = 1, y } = rows[i]; t += x + y;",
        "const { x, y } = rows[i]; t += x;",
    ] {
        let f = ir(body);
        assert!(!enters_clone(&f), "{body}\n{f}");
    }
}

#[test]
fn the_check_of_a_pattern_source_calls_the_runtime_only_to_throw() {
    let f = ir("const { x, ...rest } = rows[i]; t += x;");
    let at = f
        .find("call double @js_require_object_coercible_at(")
        .expect("the throwing call");
    let block = f[..at].rfind("\ncoercible.throw").expect("its block");
    assert!(!f[block..at].contains("br "), "{f}");
    assert!(
        f[at..].lines().nth(1).unwrap().contains("unreachable"),
        "{f}"
    );
}
