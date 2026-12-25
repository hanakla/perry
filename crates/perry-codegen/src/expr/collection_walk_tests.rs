//! The IR of the `for…of` index walk's inline steps (`collection_walk`).

use crate::{compile_module, CompileOptions};
use perry_hir::types::Type;
use perry_hir::{CompareOp, Expr, Function, Module, Param, Stmt, UpdateOp};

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
    let opts = CompileOptions {
        emit_ir_only: true,
        ..Default::default()
    };
    String::from_utf8(compile_module(&module, opts).expect("fixture must compile"))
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
}

/// The loop of a walk as perry-hir's `map_set_delete_safe_for_of` builds it,
/// with `head` at the start of its body.
fn walk_loop(next_fn: &str, epoch_fn: &str, head: Vec<Stmt>) -> String {
    const CURSOR: u32 = 20;
    const EPOCH: u32 = 21;
    const NEXT: u32 = 22;
    let call = |name: &str, args: Vec<Expr>| Expr::Call {
        byte_end: 0,
        callee: Box::new(Expr::ExternFuncRef {
            name: name.to_string(),
            param_types: Vec::new(),
            return_type: Type::Number,
        }),
        args,
        type_args: Vec::new(),
        byte_offset: 0,
        callee_text: None,
    };
    let temp = |id: u32, init: Expr| Stmt::Let {
        lexical: false,
        byte_offset: 0,
        id,
        name: format!("t{id}"),
        ty: Type::Number,
        mutable: true,
        init: Some(init),
    };
    let next_args = vec![
        Expr::LocalGet(10),
        Expr::LocalGet(CURSOR),
        Expr::LocalGet(EPOCH),
    ];
    ir_of_body(vec![
        temp(EPOCH, Expr::Number(0.0)),
        temp(NEXT, Expr::Number(0.0)),
        Stmt::For {
            init: Some(Box::new(temp(CURSOR, Expr::Integer(0)))),
            condition: Some(Expr::Sequence(vec![
                Expr::LocalSet(NEXT, Box::new(call(next_fn, next_args))),
                Expr::LocalSet(EPOCH, Box::new(call(epoch_fn, vec![Expr::LocalGet(10)]))),
                Expr::LocalSet(CURSOR, Box::new(Expr::LocalGet(NEXT))),
                Expr::Compare {
                    byte_offset: 0,
                    op: CompareOp::Ge,
                    left: Box::new(Expr::LocalGet(NEXT)),
                    right: Box::new(Expr::Number(0.0)),
                },
            ])),
            update: Some(Expr::Update {
                id: CURSOR,
                op: UpdateOp::Increment,
                prefix: true,
            }),
            body: head,
        },
    ])
}

fn binding(id: u32, init: Expr) -> Stmt {
    Stmt::Let {
        lexical: true,
        byte_offset: 0,
        id,
        name: format!("b{id}"),
        ty: Type::Any,
        mutable: false,
        init: Some(init),
    }
}

/// The bindings at the head of the body take the entry the inline step read;
/// a read after any other statement, which may collect, loads its slot again.
/// The runtime step gives the same output, so only this test shows a walk that
/// lost its inline step.
#[test]
fn the_step_is_inline_and_its_entry_serves_the_head_bindings() {
    let slot = |value: bool| {
        let (map, idx) = (Box::new(Expr::LocalGet(10)), Box::new(Expr::LocalGet(20)));
        if value {
            Expr::MapEntryValueAt { map, idx }
        } else {
            Expr::MapEntryKeyAt { map, idx }
        }
    };
    let used = |id: u32| Stmt::Expr(Expr::Void(Box::new(Expr::LocalGet(id))));
    let ir = walk_loop(
        "js_map_cursor_next",
        "js_map_compaction_epoch",
        vec![
            binding(30, slot(false)),
            binding(31, slot(true)),
            used(30),
            used(31),
        ],
    );
    assert!(
        ir.contains("map_step.probe") && ir.contains("call double @js_map_cursor_next("),
        "{ir}"
    );
    assert!(
        !ir.contains("map_entry_key.") && !ir.contains("map_entry_value."),
        "{ir}"
    );

    let ir = walk_loop(
        "js_set_cursor_next",
        "js_set_compaction_epoch",
        vec![
            used(10),
            binding(
                30,
                Expr::SetValueAt {
                    set: Box::new(Expr::LocalGet(10)),
                    idx: Box::new(Expr::LocalGet(20)),
                },
            ),
            used(30),
        ],
    );
    assert!(
        ir.contains("set_step.probe") && ir.contains("set_entry_key.fast"),
        "{ir}"
    );
}
