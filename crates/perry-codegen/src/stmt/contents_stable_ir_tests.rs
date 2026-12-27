//! A literal local that nothing writes keeps its contents proof: its
//! property reads multiply as a bare `fmul double`. The same literal after a
//! `delete` must not, or `o.y * 10` reads the deleted slot (F13). Both
//! literals are handed to a read-only callee, so neither is scalar-replaced
//! and only the binding proof decides the product.

fn compile(source: &str) -> String {
    let ast = perry_parser::parse_typescript(source, "contents_stable.ts").unwrap();
    let m = perry_hir::lower_module(&ast, "contents_stable", "contents_stable.ts").unwrap();
    String::from_utf8(
        crate::compile_module(
            &m,
            crate::CompileOptions {
                emit_ir_only: true,
                ..Default::default()
            },
        )
        .unwrap(),
    )
    .unwrap()
}

fn body<'a>(ir: &'a str, name: &str) -> &'a str {
    let at = ir
        .find(&format!("@perry_fn_contents_stable__{name}("))
        .and_then(|p| {
            ir[..p]
                .rfind("define ")
                .filter(|d| !ir[*d..p].contains('\n'))
        })
        .unwrap_or_else(|| panic!("no body for {name}: {ir}"));
    let end = ir[at..].find("\n}\n").unwrap() + at;
    &ir[at..end]
}

const SOURCE: &str = r#"
    function peek(o: { x: number; y: number }): number {
        return o.x;
    }
    function stable(): number {
        const o = { x: 1.5, y: 2.5 };
        peek(o);
        return o.x * o.y;
    }
    function deleted(): number {
        const o = { x: 1.5, y: 2.5 };
        peek(o);
        delete (o as any).y;
        return o.x * o.y;
    }
    console.log(stable(), deleted());
"#;

#[test]
fn a_literal_local_nothing_writes_keeps_its_contents_proof() {
    let ir = compile(SOURCE);
    let stable = body(&ir, "stable");
    let deleted = body(&ir, "deleted");
    assert!(
        stable.contains("fmul double") && !stable.contains("@js_dynamic_mul("),
        "a stable literal multiplies its proven slots: {stable}"
    );
    assert!(
        deleted.contains("@js_dynamic_mul("),
        "a deleted property must not keep the number proof: {deleted}"
    );
}

/// `map.set(a[1], 1)` behind `writes`: whether the key goes to the runtime
/// as a string that nothing checks.
fn key_is_a_proven_string(writes: &str) -> bool {
    let ir = compile(&format!(
        r#"
        const item: any = {{}};
        function wide(list: (string | object)[], at: number): void {{ list[at] = item; }}
        function read(list: readonly string[]): number {{ return list.length; }}
        function keys(): number {{
            const a: string[] = ["a", "b", "c"];
            const map = new Map<string, number>();
            {writes}
            map.set(a[1], 1);
            return map.size;
        }}
        console.log(keys(), wide, read);
        "#
    ));
    let keys = body(&ir, "keys");
    assert!(keys.contains("@js_map_set"), "{keys}");
    keys.contains("@js_map_set_string_")
}

#[test]
fn an_array_that_is_written_loses_the_proof_of_its_elements() {
    assert!(key_is_a_proven_string(""));
    assert!(key_is_a_proven_string("read(a);"));
    for writes in [
        r#"(a as any).push(item);"#,
        r#"(a as any).unshift(item);"#,
        r#"(a as any).splice(1, 1, item);"#,
        r#"(a as any).fill(item, 1);"#,
        r#"wide(a, 2); a.copyWithin(0, 2);"#,
        r#"wide(a, 0); a.reverse();"#,
        r#"wide(a, 1); a.sort((x) => (typeof x === "object" ? -1 : 1));"#,
        r#"[, (a as any)[1]] = [0, item];"#,
        r#"({ x: (a as any)[1] } = { x: item });"#,
        r#"for ((a as any)[1] of [item]) break;"#,
        r#"Object.assign(a, { 1: item });"#,
        r#"Object.defineProperty(a, 1, { get: () => item });"#,
        r#"Reflect.set(a, 1, item);"#,
        r#"a.forEach((_, i, self) => { if (i === 1) (self as any)[i] = item; });"#,
        r#"const put = (): void => { (a as any)[1] = item; }; put();"#,
        r#"const holder = { a }; (holder.a as any)[1] = item;"#,
        r#"const other: any = a; other[1] = item;"#,
        r#"wide(a, 1);"#,
    ] {
        assert!(!key_is_a_proven_string(writes), "{writes}");
    }
}
