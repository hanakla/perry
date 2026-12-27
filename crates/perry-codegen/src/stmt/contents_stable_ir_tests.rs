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

/// Whether `"[" + <read> + "]"` joins the read as a proven string. Anything
/// else is added by the runtime, which looks at the value.
fn joins_as_a_proven_string(read: &str) -> bool {
    let ir = compile(&format!(
        r#"
        const item: any = {{}};
        function wide(list: (string | object)[], at: number): void {{ list[at] = item; }}
        function pick(list: string[], at: number): string {{ return list[at]; }}
        function text(at: number): string {{
            const names: string[] = ["a", "b"];
            const rows: string[][] = [["a"], ["b"]];
            const local: string = "a";
            {read}
        }}
        console.log(text(1), wide, pick);
        "#
    ));
    !body(&ir, "text").contains("@js_dynamic_string_or_number_add(")
}

#[test]
fn an_array_element_is_no_proven_string() {
    assert!(joins_as_a_proven_string(r#"return "[" + local + "]";"#));
    for read in [
        r#"return "[" + names[1] + "]";"#,
        r#"return "[" + names[at] + "]";"#,
        r#"return "[" + rows[1][0] + "]";"#,
        r#"wide(names, 1); return "[" + names[1] + "]";"#,
        r#"const name = names[at]; return "[" + name + "]";"#,
        r#"const name = pick(names, at); return "[" + name + "]";"#,
    ] {
        assert!(!joins_as_a_proven_string(read), "{read}");
    }
}

#[test]
fn a_written_array_is_checked_at_the_entry_of_a_callee() {
    let ir = compile(
        r#"
        function wide(list: (string | object)[]): void { list[1] = {}; }
        function total(list: string[]): number {
            let sum = 0;
            for (let i = 0; i < list.length; i++) sum += list[i].length;
            return sum;
        }
        function untouched(): number { const a: string[] = ["a", "b"]; return total(a) + total(a); }
        function written(): number { const a: string[] = ["a", "b"]; wide(a); return total(a) + total(a); }
        console.log(untouched(), written());
        "#,
    );
    let skips_the_check = |name| body(&ir, name).contains("total$spec_b(");
    assert!(skips_the_check("untouched"), "{ir}");
    assert!(!skips_the_check("written"), "{ir}");
}
