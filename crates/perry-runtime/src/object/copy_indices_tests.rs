use super::*;
use crate::array::plain_elements::store_of;
use crate::gc::RuntimeHandleScope;

fn boxed<T>(cell: *const T) -> f64 {
    crate::value::js_nanbox_pointer(cell as i64)
}

fn object(value: f64) -> *mut ObjectHeader {
    crate::value::js_nanbox_get_pointer(value) as *mut ObjectHeader
}

fn text(name: &str) -> *mut crate::StringHeader {
    crate::string::js_string_from_bytes(name.as_ptr(), name.len() as u32)
}

fn get(value: f64, name: &str) -> f64 {
    f64::from_bits(crate::object::js_object_get_field_by_name(object(value), text(name)).bits())
}

fn numbers(values: &[f64]) -> f64 {
    crate::typedarray_hook_slots::install();
    let cell = crate::typedarray_hook_slots::js_typed_array_new_empty(
        crate::typedarray::KIND_FLOAT64 as i32,
        values.len() as i32,
    );
    for (i, &value) in values.iter().enumerate() {
        crate::typedarray_hook_slots::js_typed_array_set(cell, i as i32, value);
    }
    boxed(cell)
}

fn moving_minors() -> (u64, u64) {
    (
        crate::gc::instruments::copying_minor_cycles(),
        crate::gc::instruments::moved_objects_total(),
    )
}

#[test]
fn a_plain_target_takes_the_indices_as_elements() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let source = numbers(&[1.5, 2.5, 3.5]);
        for define in [true, false] {
            let target = boxed(js_object_alloc_plain(0));
            js_object_set_field_by_name(object(target), text("z"), 9.0);
            object_assign_one(target, source, define);
            assert_eq!((*store_of(object(target))).length, 3, "define: {define}");
            // The second source overwrites two elements and keeps the third.
            object_assign_one(target, numbers(&[7.0, 8.0]), define);
            let values = ["0", "1", "2", "z"].map(|name| get(target, name));
            assert_eq!(values, [7.0, 8.0, 3.5, 9.0], "define: {define}");
        }
    }
}

#[test]
fn a_layout_index_key_keeps_every_index_in_the_layout() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let target = boxed(js_object_alloc_plain(0));
        js_object_set_field_by_name(object(target), text("1"), 9.0);
        object_assign_one(target, numbers(&[1.5, 2.5]), true);
        assert!(store_of(object(target)).is_null());
        assert_eq!((get(target, "0"), get(target, "1")), (1.5, 2.5));
    }
}

/// A `[[Set]]` asks the prototype, so only a chain that blocks no index lets
/// the indices be defined.
#[test]
fn an_assigned_index_is_a_definition_only_under_a_chain_that_blocks_none() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let plain = js_object_alloc_plain(0);
        assert!(index_store_is_define(false, plain));
        let proto = boxed(js_object_alloc_plain(0));
        let child = js_object_alloc_plain(0);
        crate::object::js_object_set_prototype_of(boxed(child), proto);
        assert!(!index_store_is_define(false, child));
        assert!(index_store_is_define(true, child));
        let array = crate::array::js_array_alloc(0);
        assert!(!index_store_is_define(false, array.cast()));
    }
}

/// An array of holes installs no store of its length.
#[test]
fn the_holes_of_an_array_take_no_room() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let holes = crate::array::js_array_alloc_with_length_exact(5000);
        let target = boxed(js_object_alloc_plain(0));
        object_assign_one(target, boxed(holes), true);
        assert!(store_of(object(target)).is_null());
        crate::array::js_array_set_f64(holes, 2, 4.0);
        object_assign_one(target, boxed(holes), true);
        assert_eq!((*store_of(object(target))).length, 3);
        assert_eq!(get(target, "2"), 4.0);
    }
}

/// Each element is a fresh heap value, and a moving minor runs before and
/// after its birth: the target, the source and the stored values all move.
#[test]
fn elements_that_allocate_survive_a_moving_collection_at_every_step() {
    let _nursery = crate::gc::CopyingNurseryTestGuard::new(0);
    let _triggers = crate::gc::GcTriggerThresholdTestGuard::suppress_automatic_triggers();
    let _evacuate = crate::gc::knob_overrides::ForcedEvacuationTestGuard::on();
    let _poison =
        crate::arena::ProtectionModeGuard::set(crate::arena::FromSpaceProtection::PoisonOnly);
    crate::gc::register_runtime_handle_root_scanner_for_tests();
    crate::gc::gc_register_mutable_root_scanner(crate::object::shapes::scan_shape_table_rekey_mut);
    crate::gc::gc_register_mutable_root_scanner(crate::object::scan_shape_cache_roots_mut);
    crate::typedarray_hook_slots::install();
    unsafe {
        let scope = RuntimeHandleScope::new();
        let cell = crate::typedarray_hook_slots::js_typed_array_new_empty(
            crate::typedarray::KIND_BIGINT64 as i32,
            4,
        );
        let source = scope.root_nanbox_f64(boxed(cell));
        for i in 0..4 {
            let big = crate::bigint_hooks::js_bigint_from_i64(i64::from(i) + 100);
            crate::typedarray_hook_slots::js_typed_array_set(
                object(source.get_nanbox_f64()).cast(),
                i,
                crate::value::js_nanbox_bigint(big as i64),
            );
        }
        let bigints = |i: u32| {
            crate::gc::gc_collect_minor();
            let owner = object(source.get_nanbox_f64()) as usize;
            crate::typedarray_props::owner_index_value(owner, i)
        };
        let strings = |i: u32| {
            crate::gc::gc_collect_minor();
            let name = format!("a string on the heap {i}");
            Some(crate::value::js_nanbox_string(text(&name) as i64))
        };
        for define in [true, false] {
            for with_layout_index in [false, true] {
                for kind in ["bigint", "string"] {
                    let target = scope.root_nanbox_f64(boxed(js_object_alloc_plain(0)));
                    if with_layout_index {
                        let key = text("0");
                        js_object_set_field_by_name(object(target.get_nanbox_f64()), key, 0.0);
                    }
                    let before = moving_minors();
                    match kind {
                        "bigint" => copy_indices(define, &target, false, 4, bigints),
                        _ => copy_indices(define, &target, false, 4, strings),
                    }
                    crate::gc::gc_collect_minor();
                    let after = moving_minors();
                    let (cycles, moved) = (after.0 - before.0, after.1 - before.1);
                    println!("{kind}: {cycles} moving minors, {moved} objects moved");
                    assert!(cycles >= 5 && moved > 0, "{cycles} minors, {moved} moved");
                    for i in 0..4 {
                        let value = get(target.get_nanbox_f64(), &i.to_string());
                        if kind == "bigint" {
                            let big = crate::value::js_nanbox_get_pointer(value);
                            let number = crate::bigint_hooks::js_bigint_to_f64(big as *const _);
                            assert_eq!(number, f64::from(i) + 100.0);
                            continue;
                        }
                        let mut short = [0u8; crate::value::SHORT_STRING_MAX_LEN];
                        let bytes = crate::string::js_string_key_bytes(
                            JSValue::from_bits(value.to_bits()),
                            &mut short,
                        );
                        let wanted = format!("a string on the heap {i}");
                        assert_eq!(bytes, Some(wanted.as_bytes()));
                    }
                }
            }
        }
    }
}

/// The copy takes as many indices by number as [[OwnPropertyKeys]] lists
/// first, whatever the kind of the cell: one count too many skips a name, one
/// too few copies an index twice.
#[test]
fn every_byte_cell_counts_the_indices_it_lists() {
    use crate::buffer::store::{Init, store_alloc};
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    crate::typedarray_hook_slots::install();
    let mut cells: Vec<(String, usize)> = Vec::new();
    for kind in crate::typedarray::KIND_INT8..=crate::typedarray::KIND_FLOAT16 {
        let cell = crate::typedarray_hook_slots::js_typed_array_new_empty(i32::from(kind), 3);
        cells.push((format!("typed array kind {kind}"), cell as usize));
    }
    for brand in [
        crate::gc::GC_TYPE_BUFFER,
        crate::gc::GC_TYPE_BUFFER_UINT8ARRAY,
        crate::gc::GC_TYPE_BUFFER_ARRAY_BUFFER,
        crate::gc::GC_TYPE_BUFFER_SECRET_KEY,
        crate::gc::GC_TYPE_BUFFER_CRYPTO_KEY,
    ] {
        let cell = store_alloc(brand, 3, Init::Zero);
        cells.push((format!("buffer brand {brand:#x}"), cell as usize));
    }
    let shared = crate::buffer::js_shared_array_buffer_new(3);
    cells.push(("SharedArrayBuffer".into(), shared as usize));
    let undefined = f64::from_bits(crate::value::TAG_UNDEFINED);
    let backing = boxed(crate::buffer::js_array_buffer_new(8));
    let data_view = crate::buffer::js_data_view_new(backing, undefined, undefined);
    cells.push(("DataView".into(), object(data_view) as usize));
    let resizable = crate::buffer::alloc_resizable_array_buffer(8, 16);
    for (label, offset, length) in [
        ("tracking view", 2.0, undefined),
        ("view past the end", 4.0, 4.0),
    ] {
        let view = crate::buffer::js_uint8array_view(boxed(resizable), offset, length);
        cells.push((label.into(), view as usize));
    }
    crate::buffer::array_buffer_resize(resizable as usize, &[3.0]);
    let mut counted = 0;
    for (label, cell) in cells {
        // The shared block is no cell of this heap: it is given no name here.
        let named = label != "SharedArrayBuffer";
        if named {
            crate::buffer::buffer_define_own_data_prop(cell, "label", 7.0);
        }
        let source = boxed(cell as *const u8);
        let names = crate::object::js_object_get_own_property_names(source);
        let names = crate::value::js_nanbox_get_pointer(names) as *const crate::array::ArrayHeader;
        let mut short = [0u8; crate::value::SHORT_STRING_MAX_LEN];
        let listed = (0..crate::array::js_array_length(names))
            .filter(|&i| {
                let name = crate::array::js_array_get(names, i);
                let bytes = unsafe { crate::string::js_string_key_bytes(name, &mut short) };
                bytes.and_then(canonical_array_index_bytes).is_some()
            })
            .count();
        let admitted = byte_cell(source).unwrap_or_else(|| panic!("{label} is a byte cell"));
        let count = unsafe { crate::typedarray_props::owner_length(admitted.addr()) };
        assert_eq!(count as usize, listed, "{label}");
        let copy = unsafe { object_assign_one(boxed(js_object_alloc_plain(0)), source, true) };
        if named {
            assert_eq!(get(copy, "label"), 7.0, "{label}");
        }
        counted += count;
    }
    // 12 typed arrays, a Buffer, a Uint8Array and two keys of 3, and the
    // tracking view of the 1 byte that is left past its offset.
    assert_eq!(counted, 12 * 3 + 4 * 3 + 1);
}
