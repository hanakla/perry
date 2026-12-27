//! `plain_operands`: which operands of `+` are never an object nor a Symbol.
//!
//! Each case is the operand `X` of `s = s + X + "|"` in a loop, behind `setup`.

use crate::FactsConfig;

/// The mask of `s + X` (1: `s`, 2: `X`), 0 without a claim.
fn mask(setup: &str, operand: &str, others: &[(&str, &str)], cfg: &FactsConfig) -> u8 {
    let main = format!(
        "{setup}\nfunction build(n: number): string {{\n  let s = \"\";\n  \
         for (let i = 0; i < n; i++) s = s + ({operand}) + \"|\";\n  return s;\n}}\n\
         console.log(build(process.argv.length));\n"
    );
    let sources: Vec<(String, String)> = std::iter::once(("main.ts", main.as_str()))
        .chain(others.iter().copied())
        .map(|(path, src)| (path.to_string(), src.to_string()))
        .collect();
    let lowered: Vec<(String, perry_hir::Module)> = sources
        .iter()
        .map(|(path, src)| {
            let module = perry_parser::parse_typescript(src, path).expect("parses");
            let mut hir = perry_hir::lower_module(&module, path.trim_end_matches(".ts"), path)
                .expect("lowers");
            for import in &mut hir.imports {
                if let Some(name) = import.source.strip_prefix("./") {
                    import.resolved_path = Some(format!("{name}.ts"));
                }
            }
            (path.clone(), hir)
        })
        .collect();
    let list: Vec<(String, &perry_hir::Module)> =
        lowered.iter().map(|(p, m)| (p.clone(), m)).collect();
    let pf = crate::compute(&list, cfg);
    // A stopped solve has no bindings.
    let Some(mb) = pf.bindings_for("main.ts") else {
        return 0;
    };
    let offset = main.find("s + (").expect("the append") as u32 + 1;
    // `s + X` starts where `s + X + "|"` does: it is the inner of the two.
    mb.plain_operands
        .iter()
        .find(|(key, _)| *key == (offset, 0, 0))
        .map_or(0, |(_, mask)| *mask)
}

fn claims(setup: &str, operand: &str, others: &[(&str, &str)]) -> bool {
    mask(setup, operand, others, &FactsConfig::default()) & 2 != 0
}

const NAMES: &str =
    "const names: string[] = []; for (let k = 0; k < 9; k++) names.push(\"n\" + k);";

#[test]
fn a_read_that_holds_only_primitives_is_plain() {
    for (setup, operand) in [
        (NAMES, "names[i]"),
        (
            "const mixed: any[] = []; for (let k = 0; k < 9; k++) mixed.push(k % 2 ? k : k > 4);",
            "mixed[i]",
        ),
        (
            "const m = new Map<string, number>(); m.set(\"a\", 1);",
            "m.get(\"a\")",
        ),
        (
            "class User { name: string; constructor(n: string) { this.name = n; } }\n\
             const users = [new User(\"a\"), new User(\"b\")];",
            "users[i].name",
        ),
        (NAMES, "i % 2 ? names[i] : null"),
        (NAMES, "names[i] ?? 0"),
        ("const words = \"a b c\".split(\" \");", "words[i]"),
    ] {
        assert!(claims(setup, operand, &[]), "{operand}");
    }
}

#[test]
fn each_side_of_the_sum_has_its_own_claim() {
    let cfg = FactsConfig::default();
    assert_eq!(mask(NAMES, "names[i]", &[], &cfg), 3);
    let object = "const o: any = { valueOf: () => 1 };";
    assert_eq!(mask(object, "o", &[], &cfg), 1);
}

/// Values that a declared type or a look at the read alone would call plain.
#[test]
fn a_value_that_may_be_an_object_or_a_symbol_is_not_plain() {
    let object = "const o: any = { valueOf: () => \"v\" };";
    let boxed = "const box: { v: string } = { v: \"a\" };";
    let with = |parts: &[&str]| parts.join("\n");
    for (name, setup, operand) in [
        ("object", with(&[object]), "o"),
        ("symbol", "const y: any = Symbol(\"y\");".to_string(), "y"),
        (
            "a store through any",
            with(&[NAMES, object, "(names as any)[2] = o;"]),
            "names[i]",
        ),
        (
            "a store in a function that takes any",
            with(&[boxed, object, "function put(t: any) { t.v = o; } put(box);"]),
            "box.v",
        ),
        (
            "Object.assign",
            with(&[boxed, object, "Object.assign(box, { v: o });"]),
            "box.v",
        ),
        (
            "a getter",
            with(&[boxed, object, "Object.defineProperty(box, \"v\", { get: () => o });"]),
            "box.v",
        ),
        (
            "a Proxy",
            with(&[boxed, object, "const p: any = new Proxy(box, { get: () => o });"]),
            "p.v",
        ),
        (
            "code that runs from text",
            with(&[boxed, "new Function(\"t\", \"t.v = { valueOf: () => 1 }\")(box);"]),
            "box.v",
        ),
        (
            "eval",
            with(&[boxed, "(globalThis as any).eval(\"(t) => { t.v = {}; }\")(box);"]),
            "box.v",
        ),
        (
            "JSON.parse",
            "const j: { v: string } = JSON.parse(process.argv[2] ?? \"{}\");".to_string(),
            "j.v",
        ),
        (
            "structuredClone",
            with(&[object, "const c: { v: string } = structuredClone({ v: new Date(0) }) as any;"]),
            "c.v",
        ),
        (
            "Reflect.set",
            with(&[boxed, object, "Reflect.set(box, \"v\", o);"]),
            "box.v",
        ),
        (
            "a worker's message",
            "import { parentPort } from \"node:worker_threads\";\nlet got: { v: string } = { v: \"\" };\n\
             parentPort?.on(\"message\", (m: any) => { got = m; });"
                .to_string(),
            "got.v",
        ),
        (
            "a caught value",
            "let caught: any = \"\"; try { JSON.parse(\"{\"); } catch (e) { caught = e; }".to_string(),
            "caught",
        ),
    ] {
        assert!(!claims(&setup, operand, &[]), "{name}");
    }
}

#[test]
fn a_store_in_another_module_counts() {
    let setup = "import { shared, patch } from \"./other\";\npatch();";
    let other = |body: &str| {
        format!(
            "export const shared: {{ v: string }} = {{ v: \"a\" }};\n\
             export function patch(): void {{ {body} }}\n"
        )
    };
    let plain = other("shared.v = \"b\";");
    assert!(claims(setup, "shared.v", &[("other.ts", plain.as_str())]));
    let object = other("(shared as any).v = { valueOf: () => 1 };");
    assert!(!claims(setup, "shared.v", &[("other.ts", object.as_str())]));
}

/// Past the work budget, and when the caller stops it (the compiler: its
/// memory limit), the solve claims nothing.
#[test]
fn a_stopped_solve_claims_nothing() {
    use std::sync::atomic::AtomicBool;
    static STOP: AtomicBool = AtomicBool::new(true);
    for cfg in [
        FactsConfig {
            max_work: Some(1),
            ..Default::default()
        },
        FactsConfig {
            stop: Some(&STOP),
            ..Default::default()
        },
    ] {
        assert_eq!(mask(NAMES, "names[i]", &[], &cfg), 0);
    }
}

#[test]
fn the_negative_control_claims_every_operand() {
    let cfg = FactsConfig {
        sabotage: Some("plainoperand".to_string()),
        ..Default::default()
    };
    let object = "const o: any = { valueOf: () => 1 };";
    assert_eq!(mask(object, "o", &[], &cfg), 3);
}
