//! Which proof makes the element read of an async generator a Number.
use crate::expr::class_field_barrier_tests::ir_opts;

fn probe(name: &str, body: &str, group: bool) -> String {
    let source = format!("{body}\nf(5).next().then((r: any) => console.log(r));\n");
    let ast = perry_parser::parse_typescript(&source, "main.ts").unwrap();
    let mut m = perry_hir::lower_module(&ast, "main.ts", "main.ts").unwrap();
    perry_transform::inline_finally_into_returns(&mut m);
    perry_transform::lower_async_module_body(&mut m);
    perry_transform::transform_async_to_generator(&mut m);
    perry_transform::transform_generators(&mut m);
    if group {
        crate::scope_env::group_scope_boxes(&mut m);
    }
    crate::expr::dispatch::SEEN.lock().unwrap().clear();
    let ir = String::from_utf8(crate::compile_module(&m, ir_opts()).unwrap()).unwrap();
    let count = |t: &str| ir.lines().filter(|l| !l.starts_with("declare") && l.contains(t)).count();
    let seen = crate::expr::dispatch::SEEN.lock().unwrap().join("\n    ");
    format!("## {name} group={group}: coerce={} fabs={} icmp_eq={}\n    {seen}\n", count("@js_number_coerce("), count("@llvm.fabs"), count("icmp eq i64"))
}

#[test]
fn proof_source() {
    let mut out = String::new();
    for group in [false, true] {
        for (name, value) in [("test", "own[i] === undefined"), ("abs", "Math.abs(own[i])"), ("read", "own[i]"), ("minus", "own[i] - 1")] {
            out += &probe(name, &format!("async function* f(i: number) {{ yield 0; const own = [10, 20, 30]; yield {value}; }}"), group);
        }
        out += &probe("return", "async function* f(i: number) { yield 0; const own = [10, 20, 30]; return own[i] === undefined; }", group);
        out += &probe("typed return", "async function* f(i: number): any { yield 0; const own = [10, 20, 30]; return own[i] === undefined; }", group);
        out += &probe("branch", "async function* f(i: number) { yield 0; const own = [10, 20, 30]; if (own[i] === undefined) yield 1; else yield 2; }", group);
    }
    panic!("PROOF SOURCE\n{out}");
}
