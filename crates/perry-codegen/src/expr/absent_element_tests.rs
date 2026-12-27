//! An element read that no proof puts in bounds may be `undefined`, also when
//! only a proof about the array's value says that its elements are Numbers.
use crate::expr::class_field_barrier_tests::ir_opts;

/// The IR of a module whose async generator yields `value` after a suspension,
/// where `own` has no declared type.
fn ir(value: &str) -> String {
    let source = format!(
        "async function* f(i: number) {{\n\
           yield 0;\n\
           const own = [10, 20, 30];\n\
           yield {value};\n\
         }}\n\
         f(5).next().then((r) => console.log(r));\n"
    );
    let ast = perry_parser::parse_typescript(&source, "main.ts").unwrap();
    let mut m = perry_hir::lower_module(&ast, "main.ts", "main.ts").unwrap();
    perry_transform::transform_async_to_generator(&mut m);
    perry_transform::transform_generators(&mut m);
    String::from_utf8(crate::compile_module(&m, ir_opts()).unwrap()).expect("LLVM IR is UTF-8")
}

fn calls(ir: &str, symbol: &str) -> usize {
    ir.lines()
        .filter(|l| !l.starts_with("declare") && l.contains(symbol))
        .count()
}

#[test]
fn a_test_against_undefined_of_an_element_that_may_be_absent_is_emitted() {
    let equalities = |value: &str| calls(&ir(value), "icmp eq i64");
    assert!(equalities("own[i] === undefined") > equalities("(own[i], false)"));
    assert_eq!(
        equalities("Math.sqrt(i) === undefined"),
        equalities("(Math.sqrt(i), false)"),
        "a Number is never undefined"
    );
}

#[test]
fn a_math_operand_that_may_be_absent_is_converted() {
    let conversions = |value: &str| calls(&ir(value), "@js_number_coerce(");
    assert!(conversions("Math.abs(own[i])") > conversions("own[i]"));
    assert_eq!(
        conversions("Math.abs(own.length)"),
        conversions("own.length")
    );
}
