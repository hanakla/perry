//! Which slot takes the value an async function settles with: the raw double
//! only for a proven Number, the JS value for everything else.
use crate::expr::class_field_barrier_tests::ir_opts;

const RAW: &str = "call double @js_iter_result_set_f64(";
const VALUE: &str = "call double @js_iter_result_set(";

/// The IR of a module whose async function `f(a, i)` returns `result`.
fn ir(result: &str) -> String {
    let source = format!(
        "async function f(a: number[], i: number) {{\n\
           await null;\n\
           const own = [10, 20, 30];\n\
           return {result};\n\
         }}\n\
         f([1], 0).then((v) => console.log(v));\n"
    );
    let ast = perry_parser::parse_typescript(&source, "main.ts").unwrap();
    let mut m = perry_hir::lower_module(&ast, "main.ts", "main.ts").unwrap();
    perry_transform::transform_async_to_generator(&mut m);
    perry_transform::transform_generators(&mut m);
    String::from_utf8(crate::compile_module(&m, ir_opts()).unwrap()).expect("LLVM IR is UTF-8")
}

#[test]
fn an_element_read_that_may_miss_settles_as_its_js_value() {
    for result in [
        "own[5]",
        "own[i]",
        "a[i]",
        "a[i] || a[i + 1]",
        "own[0] && own[i]",
    ] {
        let ir = ir(result);
        assert!(!ir.contains(RAW), "{result} is no proven Number:\n{ir}");
        assert!(ir.contains(VALUE), "{result} keeps its JS value:\n{ir}");
    }
}

#[test]
fn a_proven_number_settles_as_a_raw_double_with_no_conversion() {
    for result in ["Math.sqrt(i)", "1.5"] {
        let ir = ir(result);
        let at = ir
            .find(RAW)
            .unwrap_or_else(|| panic!("{result} is a Number:\n{ir}"));
        let before = ir[..at].lines().rev().nth(1).unwrap_or_default();
        assert!(
            !before.contains("@js_number_coerce"),
            "{result} needs no ToNumber: {before}"
        );
    }
}
