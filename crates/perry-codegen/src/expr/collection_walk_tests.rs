//! The IR of the `for…of` index walk's inline steps (`collection_walk`).

use crate::{compile_module, CompileOptions};
use perry_hir::types::Type;
use perry_hir::{Expr, Function, Module, Param, Stmt};

fn param(id: u32, name: &str) -> Param {
    Param {
        byte_offset: 0,
        id,
        name: name.to_string(),
        ty: Type::Any,
        default: None,
        decorators: Vec::new(),
        is_rest: false,
        arguments_object: None,
    }
}

fn entry_read_ir(value_slot: bool) -> String {
    let read = if value_slot {
        Expr::MapEntryValueAt {
            map: Box::new(Expr::LocalGet(10)),
            idx: Box::new(Expr::LocalGet(11)),
        }
    } else {
        Expr::MapEntryKeyAt {
            map: Box::new(Expr::LocalGet(10)),
            idx: Box::new(Expr::LocalGet(11)),
        }
    };
    ir_of_body(vec![Stmt::Return(Some(read), 0)])
}

fn ir_of_body(body: Vec<Stmt>) -> String {
    let f = Function {
        byte_offset: 0,
        id: 1,
        name: "read".to_string(),
        type_params: Vec::new(),
        params: vec![param(10, "m"), param(11, "i")],
        return_type: Type::Any,
        body,
        is_async: false,
        is_generator: false,
        is_strict: true,
        was_plain_async: false,
        was_unrolled: false,
        construct_only: false,
        is_exported: false,
        captures: Vec::new(),
        decorators: Vec::new(),
    };
    let mut module = Module::new("map_entry_at_test.ts");
    module.functions = vec![f];
    ir_of(&module)
}

fn ir_of(module: &Module) -> String {
    let opts = CompileOptions {
        emit_ir_only: true,
        ..Default::default()
    };
    String::from_utf8(compile_module(module, opts).expect("fixture must compile"))
        .expect("LLVM IR is UTF-8")
}

/// The admitted receiver reads the slot inline — a `GC_TYPE_MAP` header test,
/// a live-size bounds check, the `entries` buffer re-read — and the runtime
/// helper is kept as the fallback for every miss.
#[test]
fn map_entry_reads_are_inline_with_the_helper_as_the_fallback() {
    let key_ir = entry_read_ir(false);
    assert!(
        key_ir.contains("map_entry_key.head")
            && key_ir.contains("map_entry_key.fast")
            && key_ir.contains("icmp eq i8")
            && key_ir.contains("load double")
            && key_ir.contains("call double @js_map_entry_key_raw_at("),
        "the key read should be inline with the helper as fallback:\n{key_ir}"
    );
    let value_ir = entry_read_ir(true);
    assert!(
        value_ir.contains("map_entry_value.fast")
            && value_ir.contains("call double @js_map_entry_value_raw_at("),
        "the value read should be inline with the helper as fallback:\n{value_ir}"
    );
    // The value slot is the second word of the 16-byte entry.
    assert!(
        value_ir.contains("add i64 %") && value_ir.contains(", 8\n") || value_ir.contains(", 8 "),
        "the value read should offset by one word within the entry:\n{value_ir}"
    );
    let set_ir = ir_of_body(vec![Stmt::Return(
        Some(Expr::SetValueAt {
            set: Box::new(Expr::LocalGet(10)),
            idx: Box::new(Expr::LocalGet(11)),
        }),
        0,
    )]);
    assert!(
        set_ir.contains("set_entry_key.fast")
            && set_ir.contains("call double @js_set_value_raw_at("),
        "the element read should be inline with the helper as fallback:\n{set_ir}"
    );
}

/// The IR of the one loop in `src`. `proven`: the facts prove that it walks a
/// plain collection, else it asks the value at its entry.
fn walk_ir(src: &str, proven: bool) -> String {
    let source = src.to_string();
    let mut module = std::thread::Builder::new()
        .stack_size(32 * 1024 * 1024)
        .spawn(move || {
            let mut cache = perry_diagnostics::SourceCache::new();
            let parsed = perry_parser::parse_typescript_with_cache(&source, "walk.ts", &mut cache)
                .expect("parses");
            perry_hir::lower_module(&parsed.module, "walk", "walk.ts").expect("lowers")
        })
        .expect("spawn")
        .join()
        .expect("lowering thread");
    crate::scope_env::group_scope_boxes(&mut module);
    if proven {
        let every_loop = (1..=src.len() as u32 + 1).collect();
        let taken = perry_hir::collection_walk::take_index_walks(&mut module, &every_loop, false);
        assert_eq!(taken, 1, "{src}");
    }
    ir_of(&module)
}

/// The loops start as source, because the inline step matches the shape that
/// perry-hir gives a walk. The runtime step gives the same output, so only this
/// test shows a walk that lost its inline step.
#[test]
fn a_loop_in_the_source_steps_inline_and_its_bindings_take_the_entry() {
    for (kind, ty, head, item) in [
        ("map", "Map<number, number>", "const [k, v] of c", "k + v"),
        (
            "map",
            "Map<number, number>",
            "const [k, v] of c.entries()",
            "k + v",
        ),
        ("map", "Map<number, number>", "const k of c.keys()", "k"),
        ("map", "Map<number, number>", "const v of c.values()", "v"),
        ("set", "Set<number>", "const v of c", "v"),
        ("set", "Set<number>", "const v of c.values()", "v"),
    ] {
        let ir = walk_ir(
            &format!(
                "export function sum(c: {ty}): number {{\n\
                   let t = 0;\n\
                   for ({head}) t += {item};\n\
                   return t;\n\
                 }}\n"
            ),
            true,
        );
        assert!(
            ir.contains(&format!("{kind}_step.probe"))
                && ir.contains(&format!("call double @js_{kind}_cursor_next(")),
            "`for ({head})` should step inline with the helper as fallback:\n{ir}"
        );
        assert!(
            !ir.contains("_entry_key.") && !ir.contains("_entry_value."),
            "the bindings of `for ({head})` should take the entry of the step:\n{ir}"
        );
    }
}

/// The runtime step reads the key and then the value. The second read may
/// collect, so the body takes the key from its root and not from the call.
#[test]
fn the_key_of_the_runtime_step_is_rooted_while_the_value_is_read() {
    let ir = walk_ir(
        "export function count(c: Map<string, string>): number {\n\
           let t = 0;\n\
           for (const [k, v] of c) t += k.length + v.length;\n\
           return t;\n\
         }\n",
        true,
    );
    let read_by = |name: &str| {
        ir.lines()
            .find_map(|line| line.trim().split_once(&format!(" = call double @{name}(")))
            .unwrap_or_else(|| panic!("no call of {name}:\n{ir}"))
            .0
    };
    let taken = |reg: &str| ir.contains(&format!("[ {reg}, %map_step.found"));
    assert!(taken(read_by("js_map_entry_value_raw_at")), "{ir}");
    assert!(!taken(read_by("js_map_entry_key_raw_at")), "{ir}");
}

/// A closure writes the bindings, so each has storage that is allocated before
/// the binding reads its slot: at the start of the body in a function, at the
/// binding in the module's own code. The allocation may collect, so every
/// binding loads its slot again.
#[test]
fn bindings_after_an_allocation_read_the_slots_again() {
    let map = "let [k, v] of c) out.push(() => { k += 1; v += 1; return k + v; });";
    let set = "let k of c) out.push(() => { k += 1; return k; });";
    for (kind, ty, rest) in [
        ("map", "Map<number, number>", map),
        ("set", "Set<number>", set),
    ] {
        let in_function = format!(
            "export function read(c: {ty}): (() => number)[] {{\n\
               const out: (() => number)[] = [];\n\
               for ({rest}\n\
               return out;\n\
             }}\n"
        );
        let in_module = format!(
            "const out: (() => number)[] = [];\n\
             const c: {ty} = new {ty}();\n\
             for ({rest}\n\
             console.log(out.length);\n"
        );
        for src in [in_function, in_module] {
            let ir = walk_ir(&src, true);
            assert!(ir.contains(&format!("{kind}_step.probe")), "{src}\n{ir}");
            assert!(
                ir.contains(&format!("{kind}_entry_key.fast")),
                "the first binding should load its slot:\n{src}\n{ir}"
            );
            assert!(
                kind == "set" || ir.contains("map_entry_value.fast"),
                "the second binding should load its slot:\n{src}\n{ir}"
            );
        }
    }
}

/// The store into a `PerryPod` binding reads the fields of the value, which may
/// run a getter and so collect. The binding after it loads its slot again.
#[test]
fn a_binding_after_a_store_that_may_collect_reads_its_slot_again() {
    let ir = walk_ir(
        "export function read(c: Map<{ id: number }, number[]>): number {\n\
           var p: PerryPod<{ id: PerryU32 }> = { id: 0 };\n\
           let t = 0;\n\
           for (var [p, q] of c) t += p.id + q.length;\n\
           return t;\n\
         }\n",
        true,
    );
    assert!(
        ir.contains("map_step.probe") && ir.contains("call i64 @js_native_abi_check_pod_object("),
        "{ir}"
    );
    assert!(
        !ir.contains("map_entry_key.") && ir.contains("map_entry_value.fast"),
        "{ir}"
    );
}

/// A loop that asks the value at its entry may step an iterator, so its test is
/// not the walk's alone. It steps through the runtime and reads the entry
/// inline.
#[test]
fn a_loop_that_asks_at_its_entry_steps_through_the_runtime() {
    let ir = walk_ir(
        "export function sum(c: Map<number, number>): number {\n\
           let t = 0;\n\
           for (const [k, v] of c) t += k + v;\n\
           return t;\n\
         }\n",
        false,
    );
    // A runtime function is always declared, so a call is a line that is no
    // declaration.
    let calls = |name: &str| {
        ir.lines()
            .any(|line| line.contains(name) && !line.starts_with("declare"))
    };
    assert!(
        calls("@js_collection_walk_iterator(")
            && calls("@js_map_cursor_next(")
            && ir.contains("map_entry_key.fast")
            && !ir.contains("map_step."),
        "{ir}"
    );
}
