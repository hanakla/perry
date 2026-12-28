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

/// Whether `"[" + <read> + "]"` joins the read as a proven string. Any other
/// value takes ToPrimitive first.
fn joins_as_a_proven_string(read: &str) -> bool {
    let ir = compile(&format!(
        r#"
        const item: any = {{}};
        function wide(list: (string | object)[], at: number): void {{ list[at] = item; }}
        function pick(list: string[], at: number): string {{ return list[at]; }}
        function made(): string[] {{ return ["a", "b"]; }}
        function text(at: number): string {{
            const names: string[] = ["a", "b"];
            const local: string = "a";
            {read}
        }}
        console.log(text(1), text(7), wide, pick);
        "#
    ));
    !body(&ir, "text").contains("@js_to_primitive_default_for_add(")
}

#[test]
fn an_array_element_is_no_proven_string() {
    assert!(joins_as_a_proven_string(r#"return "[" + local + "]";"#));
    let reads = [
        r#"wide(names, 1); return "[" + names[at] + "]";"#,
        r#"names.push("c"); return "[" + names[at] + "]";"#,
        r#"wide(names, 1); const name = names[at]; return "[" + name + "]";"#,
        r#"const name = pick(names, at); return "[" + name + "]";"#,
    ];
    let taken: Vec<_> = reads
        .into_iter()
        .filter(|read| joins_as_a_proven_string(read))
        .collect();
    assert!(taken.is_empty(), "{taken:#?}");
}

/// Reads of an element that is there, of an array that only strings go into.
#[test]
fn a_present_element_of_a_string_only_array_is_a_proven_string() {
    let reads = [
        r#"for (const name of names) return "[" + name + "]"; return "";"#,
        r#"names.push("c" + at); for (const name of names) return "[" + name + "]"; return "";"#,
        r#"names.push("c", "d"); for (const name of names) return "[" + name + "]"; return "";"#,
        r#"for (let i = 0; i < names.length; i++) return "[" + names[i] + "]"; return "";"#,
        r#"const name: string = names[at & 1]; return "[" + name + "]";"#,
        r#"const list = made(); for (const name of list) return "[" + name + "]"; return "";"#,
    ];
    let left: Vec<_> = reads
        .into_iter()
        .filter(|read| !joins_as_a_proven_string(read))
        .collect();
    assert!(left.is_empty(), "{left:#?}");
}

#[test]
fn an_element_that_can_be_absent_or_another_value_is_no_proven_string() {
    let walk = r#"for (const name of names) return "[" + name + "]"; return "";"#;
    let mut reads: Vec<String> = [
        "names[1] = item;",
        "names.push(item);",
        "names.push(\"c\", item);",
        "names.length = 3;",
        "names.pop();",
        "wide(names, 1);",
        "const add = () => { names.push(item); }; add();",
        "const other = { list: names }; wide(other.list, 1);",
        "const alias = names; alias[1] = item;",
        "names.push.call(names, item);",
        "const push: any = names.push; push.call(names, item);",
        "Array.prototype.push.call(names, item);",
        "(names as any)[\"push\"](item);",
        "names.unshift(item);",
        "names.fill(item);",
        "names.splice(1, 1, item);",
        "names.copyWithin(0, 1);",
        "Object.defineProperty(names, 1, { value: item });",
        "Reflect.set(names, 1, item);",
        "Object.assign(names, [item]);",
        "[(names as any)[1]] = [item];",
        "const box: any = {}; box.list = names; box.list[1] = item;",
        "for (const list of [names]) (list as any)[1] = item;",
    ]
    .into_iter()
    .map(|write| format!("{write} {walk}"))
    .collect();
    reads.extend(
        [
            r#"return "[" + names[at & 3] + "]";"#,
            r#"return "[" + names[at - 1] + "]";"#,
            r#"const holes: string[] = ["a", , "b"] as any; for (const name of holes) return "[" + name + "]"; return "";"#,
            r#"for (let i = -1; i < names.length; i++) return "[" + names[i] + "]"; return "";"#,
            r#"for (let i = 0; i < names.length; i++) { i += at; return "[" + names[i] + "]"; } return "";"#,
            r#"var i = 0; for (i = 0; i < names.length; i++) {} return "[" + names[i] + "]";"#,
        ]
        .map(String::from),
    );
    let taken: Vec<_> = reads
        .iter()
        .filter(|read| joins_as_a_proven_string(read))
        .collect();
    assert!(taken.is_empty(), "{taken:#?}");
}

/// `eval` and `new Function` can replace `push` or write the array.
#[test]
fn a_program_with_dynamic_code_has_no_string_only_array() {
    let census = perry_hir::ProtoCensus {
        dynamic_code: true,
        ..Default::default()
    };
    let read = r#"for (const name of names) return "[" + name + "]"; return "";"#;
    let proven =
        crate::proto_constants::with_test_census(census, || joins_as_a_proven_string(read));
    assert!(!proven);
}
