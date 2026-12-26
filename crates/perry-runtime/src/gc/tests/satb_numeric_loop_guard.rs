//! The versioned object-array write loop stores Numbers raw, without the
//! snapshot log. A key taken from a table may be written for the first time
//! inside that loop, over a reference, so its guard refuses while a full cycle
//! marks and the loop keeps to the ordinary, logging stores.

use super::super::*;
use super::support::*;
use crate::object::property_ops::put_value::js_object_array_keytable_write_guard;

fn boxed(ptr: *const u8) -> f64 {
    f64::from_bits(ptr_bits(ptr as usize))
}

#[test]
fn the_key_table_loop_guard_refuses_while_a_cycle_marks() {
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
        let ok = js_object_array_keytable_write_guard(array, table, 2, 2, lanes.as_mut_ptr());
        (ok, lanes)
    };
    assert!(!satb_marking());
    assert_eq!(ask(), (1, [1, 2]), "the loop is licensed with no cycle");
    let valid_ptrs = ValidPointerSet::new();
    {
        let _marking = IncrementalMarkBarrierTestGuard::new(&valid_ptrs);
        assert!(satb_marking());
        assert_eq!(ask(), (0, [-7; 2]), "refused, with no lane published");
    }
    assert!(!satb_marking());
    assert_eq!(ask(), (1, [1, 2]), "licensed again after the cycle");
}
