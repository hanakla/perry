//! Element reads of arrays nothing proves: the shared test of an arithmetic
//! tree (`element_tree.rs`) and of a loop (`element_hold.rs`).

use crate::{compile_module, CompileOptions};

fn ir(src: &str) -> String {
    let src = src.to_string();
    let module = std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(move || {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(&src, "e.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "e", "e.ts").expect("lowers")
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

fn labels(ir: &str, stem: &str) -> usize {
    ir.lines()
        .filter(|l| l.starts_with(stem) && l.trim_end().ends_with(':'))
        .count()
}

/// The lines of the block whose label starts with `stem`.
fn block<'a>(ir: &'a str, stem: &str) -> &'a str {
    let start = ir.find(&format!("\n{stem}")).expect("the block");
    let end = ir[start + 1..]
        .find("\n\n")
        .map_or(ir.len(), |n| start + 1 + n);
    &ir[start..end]
}

fn of_expression(params: &str, e: &str) -> String {
    ir(&format!(
        "export function f({params}): any {{ return {e}; }}\n"
    ))
}

#[test]
fn a_tree_tests_each_array_once() {
    for (e, arrays) in [
        ("p[0] + p[1] + p[2]", 1),
        ("p[0] * q[0] + p[1] * q[1] + p[2] * q[2]", 2),
        ("k - (p[0] - p[1]) / 2", 1),
    ] {
        let f = of_expression("p: any, q: any, k: any", e);
        assert_eq!(labels(&f, "etree.merge"), 1, "{e}\n{f}");
        assert_eq!(labels(&f, "etree.prefix"), arrays, "{e}\n{f}");
        // The last array's block computes the tree and tests the result once.
        let hot = block(&f[f.rfind("\netree.prefix").unwrap()..], "etree.prefix");
        assert!(!hot.contains("call"), "{e}\n{f}");
        assert_eq!(hot.matches("fcmp ord").count(), 1, "{e}\n{f}");
        assert!(!hot.contains("icmp"), "{e}\n{f}");
    }
}

/// A tree that failed the test runs its ordinary lowering alone from then on,
/// and LLVM is not told that this is unlikely.
#[test]
fn a_tree_that_failed_the_test_is_not_tested_again() {
    let f = of_expression("p: any", "p[0] + p[1] + p[2]");
    let failed = block(&f, "etree.failed");
    let store = failed.lines().find(|l| l.contains("store i8 1, ptr "));
    let slot = store
        .expect("a failure is kept")
        .rsplit(' ')
        .next()
        .unwrap();
    let lines: Vec<&str> = f.lines().map(str::trim).collect();
    let choice = lines
        .iter()
        .find(|l| l.starts_with("br ") && l.contains("label %etree.test"))
        .expect("the test is behind a branch");
    assert!(choice.contains("label %etree.ordinary"), "{f}");
    assert!(!choice.contains("!prof"), "{f}");
    assert!(
        lines
            .iter()
            .any(|l| l.ends_with(&format!("load i8, ptr {slot}"))),
        "{f}"
    );
    let clear = format!("store i8 0, ptr {slot}");
    assert_eq!(lines.iter().filter(|l| **l == clear).count(), 1, "{f}");
}

#[test]
fn a_tree_with_an_operand_that_runs_code_declines() {
    for e in [
        "p[0] + q.x + p[1]",
        "p[0] + (q() + p[1])",
        "p[0] + p[k] + p[1]",
    ] {
        let f = of_expression("p: any, q: any, k: any", e);
        assert_eq!(labels(&f, "etree.merge"), 0, "{e}\n{f}");
    }
}

fn of_loop(body: &str) -> String {
    ir(&format!(
        "export function f(o: any, g: any): any {{ let t: any = 0; \
         for (let i = 0; i < o.length; i++) {{ {body} }} return t; }}\n"
    ))
}

const TUPLE: &str = "const p = o[i]; t += p[0] + p[1];";

/// The entry-block slot of the first hold: what a retest that succeeds sets.
fn valid_slot(ir: &str) -> String {
    let fill = block(ir, "ehold.fill");
    let store = fill
        .lines()
        .find(|l| l.contains("store i8 1, ptr "))
        .expect("the fill sets the byte");
    store.rsplit(' ').next().unwrap().to_string()
}

#[test]
fn a_call_ends_what_the_loop_holds() {
    let f = of_loop(&format!("{TUPLE} t += o[i]; g(t);"));
    let clear = format!("store i8 0, ptr {}", valid_slot(&f));
    let lines: Vec<&str> = f.lines().map(str::trim).collect();
    let calls: Vec<usize> = (0..lines.len())
        .filter(|&n| lines[n].contains("call double @js_dynamic_string_or_number_add("))
        .collect();
    assert!(!calls.is_empty(), "{f}");
    for n in calls {
        assert!(
            lines[n.saturating_sub(12)..n].contains(&clear.as_str()),
            "{f}"
        );
    }
}

/// Only what an element tree reads as a tuple says that `o` is an Array. Every
/// other loop may run over a typed array, a String or a record, and gets the
/// code it has without a hold.
#[test]
fn only_a_source_of_tuples_is_held() {
    for body in [
        "t += o[i];",
        "if (o[i] === g) t++;",
        "const p = o[i]; t += p[0];",
        "const p = o[i]; t += g(() => p[0] + p[1]);",
        "const p = g(i); t += p[0] + p[1] + o[i];",
    ] {
        let f = of_loop(body);
        assert_eq!(labels(&f, "ehold.retest"), 0, "{body}\n{f}");
    }
    assert_ne!(labels(&of_loop(TUPLE), "ehold.retest"), 0);
}

#[test]
fn a_binding_the_loop_writes_is_not_held() {
    let f = of_loop(&format!("{TUPLE} o = g;"));
    assert_eq!(labels(&f, "ehold.retest"), 0, "{f}");
}
