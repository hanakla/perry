//! The versioned object-array write loop stores Numbers raw, without the
//! snapshot log. Its targets may still hold references, so its guards refuse
//! while a full cycle marks and the loop keeps to the ordinary, logging stores.

use super::super::*;
use super::support::*;
use crate::object::property_ops::put_value::{
    js_object_array_keytable_write_guard, js_object_array_numeric_write_guard,
};

fn boxed(ptr: *const u8) -> f64 {
    f64::from_bits(ptr_bits(ptr as usize))
}

#[test]
fn the_object_array_loop_guards_refuse_while_a_cycle_marks() {
    let _guard = GcTestIsolationGuard::new();
    let _no_gc = GcSuppressScope::new();
    incremental_mark_barrier_disable();
    const CLASS: u32 = 0x5c68_0a;
    let names = b"satb_loop_a\0satb_loop_v\0";
    let keys =
        crate::object::js_build_class_keys_array(CLASS, 2, names.as_ptr(), names.len() as u32, 0);
    let boxes: Vec<f64> = (0..2)
        .map(|_| {
            let object = crate::object::js_object_alloc_class_inline_keys(CLASS, 0, 2, keys);
            boxed(object.cast())
        })
        .collect();
    let array = boxed(crate::array::js_array_from_f64(boxes.as_ptr(), 2).cast());
    let names: Vec<f64> = (0..2)
        .map(|slot| f64::from_bits(crate::array::js_array_get(keys, slot).bits()))
        .collect();
    let table = boxed(crate::array::js_array_from_f64(names.as_ptr(), 2).cast());

    let ask = || {
        let mut lanes = [-7i64; 2];
        let by_table = js_object_array_keytable_write_guard(array, table, 2, 2, lanes.as_mut_ptr());
        let fixed = js_object_array_numeric_write_guard(array, names[0], names[1], 0.0, 0.0, 2, 2);
        (by_table, lanes, fixed)
    };
    let licensed = (1, [1, 2], 2 << 16 | 1);
    assert!(!satb_marking());
    assert_eq!(ask(), licensed, "the loops are licensed with no cycle");
    let valid_ptrs = ValidPointerSet::new();
    {
        let _marking = IncrementalMarkBarrierTestGuard::new(&valid_ptrs);
        assert!(satb_marking());
        assert_eq!(ask(), (0, [-7; 2], 0), "refused, with no lane published");
    }
    assert!(!satb_marking());
    assert_eq!(ask(), licensed, "licensed again after the cycle");
}

thread_local! {
    static KEY_READS: std::cell::Cell<u32> = const { std::cell::Cell::new(0) };
}

extern "C" fn read_key(
    _closure: *const crate::closure::ClosureHeader,
    _this: crate::closure::JsThis,
) -> f64 {
    KEY_READS.with(|reads| reads.set(reads.get() + 1));
    f64::from_bits(crate::value::TAG_UNDEFINED)
}

/// The loop reads a key once for each store. A read by the guard would be one
/// getter call too many, whether the loop is then licensed or refused.
#[test]
fn the_key_table_guard_runs_no_getter_of_the_table() {
    let _guard = GcTestIsolationGuard::new();
    let _no_gc = GcSuppressScope::new();
    incremental_mark_barrier_disable();
    let key = crate::string::intern_ascii_literal(b"a");
    let name = crate::value::js_nanbox_string(key as i64);
    let object = crate::object::js_object_alloc_null_proto(0, 0);
    crate::object::js_object_set_field_by_name(object, key, 0.0);
    let array = boxed(crate::array::js_array_from_f64([boxed(object.cast())].as_ptr(), 1).cast());
    let table = crate::array::js_array_from_f64([name, name].as_ptr(), 2);
    let get = crate::closure::js_closure_alloc(crate::fn_info!(read_key, 0), 0);
    crate::object::set_accessor_descriptor(
        table as usize,
        "1".to_string(),
        crate::object::AccessorDescriptor {
            get: boxed(get.cast()).to_bits(),
            set: 0,
        },
    );
    let ask = || {
        let mut lanes = [-7i64; 2];
        let answer = js_object_array_keytable_write_guard(
            array,
            boxed(table.cast()),
            2,
            1,
            lanes.as_mut_ptr(),
        );
        (answer, lanes, KEY_READS.with(std::cell::Cell::get))
    };
    assert_eq!(ask(), (0, [-7; 2], 0), "no cycle");
    let valid_ptrs = ValidPointerSet::new();
    let _marking = IncrementalMarkBarrierTestGuard::new(&valid_ptrs);
    assert!(satb_marking());
    assert_eq!(ask(), (0, [-7; 2], 0), "a cycle marks");
    crate::array::js_array_get(table, 1);
    assert_eq!(
        KEY_READS.with(std::cell::Cell::get),
        1,
        "the getter is live"
    );
}
