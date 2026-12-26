//! The inline append does not depend on where the receiver's binding lives:
//! only the write-back of a replaced head does.

use crate::{compile_module, CompileOptions};

fn module_ir(source: &str) -> String {
    let source = source.to_string();
    std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(move || {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed =
                perry_parser::parse_typescript_with_cache(&source, "push.ts", &mut cache).unwrap();
            let m = perry_hir::lower_module(&parsed.module, "push", "push.ts").unwrap();
            let opts = CompileOptions {
                emit_ir_only: true,
                ..Default::default()
            };
            String::from_utf8(compile_module(&m, opts).unwrap()).unwrap()
        })
        .unwrap()
        .join()
        .unwrap()
}

#[test]
fn a_push_through_any_binding_takes_the_inline_store() {
    for (what, source) in [
        (
            "a module variable a closure also pushes to",
            "const g: number[] = []; const add = (v: number): number => g.push(v); \
             export function f(n: number): number { return g.push(1) + add(n); }",
        ),
        (
            "a captured variable",
            "export function f(): (v: number) => number { const l: number[] = []; \
             return (v: number): number => l.push(v); }",
        ),
        (
            "a captured variable that is reassigned",
            "export function f(): (v: number) => number { let l: number[] = []; \
             return (v: number): number => { if (v < 0) l = []; return l.push(v); }; }",
        ),
    ] {
        let ir = module_ir(source);
        assert!(ir.contains("\napush.inbounds"), "{what}:\n{ir}");
    }
}

/// An argument that may rebind the receiver keeps the inline store; only the
/// head's write-back is conditional.
#[test]
fn a_spec_ordered_push_takes_the_inline_store() {
    let ir = module_ir(
        "let g: { x: number }[] = []; export function reset(): void { g = []; } \
         export function f(make: () => { x: number }): void { g.push(make()); }",
    );
    assert!(ir.contains("\napush.inbounds"), "{ir}");
    let branches: Vec<&str> = ir
        .lines()
        .filter(|line| line.contains(" label %apush.spec.writeback"))
        .collect();
    assert!(!branches.is_empty(), "{ir}");
    for branch in branches {
        assert!(branch.trim_start().starts_with("br i1 %"), "{branch}\n{ir}");
    }
}

/// `a.push(x, y, z)` of plain Numbers writes the three slots and one length in
/// its own block, with no call between them.
#[test]
fn a_push_of_several_numbers_stores_them_in_one_step() {
    let ir = module_ir(
        "const g: number[] = [];
         export function f(i: number): void { g.push(i, i + 1, i + 2); }",
    );
    let (_, store) = ir.split_once("\napushn.store").expect("the inline store");
    let store = store.split_once("\n  br label").expect("its end").0;
    assert_eq!(store.matches("store double ").count(), 3, "{store}");
    assert_eq!(store.matches("store i32 ").count(), 2, "{store}");
    assert!(!store.contains("call "), "{store}");
    let (_, other) = ir.split_once("\napushn.other").expect("the other calls");
    let other = other.split_once("\napushn.").expect("its end").0;
    assert!(other.contains("call "), "{other}");
}
