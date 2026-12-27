//! The receivers that take a builtin before the probes of the by-name dispatcher.
use super::{cell_builtin, class_holder::MethodKey};
use crate::closure::{ClosureHeader, JsThis};
use crate::value::{js_nanbox_pointer, TAG_UNDEFINED};

const UNDEFINED: f64 = f64::from_bits(TAG_UNDEFINED);

crate::perry_thread_local! {
    static VISITS: std::cell::RefCell<Vec<[f64; 2]>> = const { std::cell::RefCell::new(Vec::new()) };
}

extern "C" fn record(_: *const ClosureHeader, this: JsThis, value: f64, _: f64, _: f64) -> f64 {
    VISITS.with(|visits| visits.borrow_mut().push([this.as_f64(), value]));
    UNDEFINED
}

unsafe fn plain(recv: f64, name: &str, args: &[f64]) -> Option<f64> {
    let key = MethodKey {
        text: Some(name),
        ..MethodKey::bytes(name.as_bytes())
    };
    cell_builtin::call(recv, &key, args.as_ptr(), args.len())
}

fn visits() -> Vec<[u64; 2]> {
    let visits = VISITS.with(std::cell::RefCell::take);
    visits.iter().map(|v| v.map(f64::to_bits)).collect()
}

#[test]
fn a_plain_collection_and_a_plain_array_run_their_builtin() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    crate::gc::initialize_runtime_fixture();
    crate::object::js_get_global_this();
    let callback =
        js_nanbox_pointer(crate::closure::js_closure_alloc(crate::fn_info!(record, 3), 0) as i64);
    let map = crate::map::js_map_alloc(4);
    crate::map::js_map_set(map, 1.0, 10.0);
    let set = crate::set::js_set_alloc(4);
    crate::set::js_set_add(set, 20.0);
    let array = crate::array::js_array_from_f64([30.0].as_ptr(), 1);
    unsafe {
        for (recv, value) in [
            (js_nanbox_pointer(map as i64), 10.0f64),
            (js_nanbox_pointer(set as i64), 20.0),
            (js_nanbox_pointer(array as i64), 30.0),
        ] {
            assert!(plain(recv, "forEach", &[callback, 7.0]).is_some());
            assert_eq!(visits(), [[7.0f64, value].map(f64::to_bits)]);
        }
        let array = js_nanbox_pointer(array as i64);
        assert_eq!(plain(array, "push", &[31.0]), Some(2.0));
        assert!(plain(array, "noSuchMethod", &[]).is_none());

        let other = js_nanbox_pointer(crate::set::js_set_alloc(4) as i64);
        assert!(plain(js_nanbox_pointer(set as i64), "union", &[other]).is_some());
        assert!(plain(js_nanbox_pointer(map as i64), "clear", &[]).is_some());
        assert_eq!((*map).size, 0);
    }
}

#[test]
fn a_collection_with_its_own_property_takes_the_dispatcher() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    let map = crate::map::js_map_alloc(4);
    crate::map::js_map_set(map, 1.0, 10.0);
    unsafe {
        assert!(crate::object::cell_meta::cell_expando_ensure(map as usize).is_some());
        assert!(plain(js_nanbox_pointer(map as i64), "clear", &[]).is_none());
        assert_eq!((*map).size, 1);
    }
}

/// The proof is asked with a value that is no property key, which the layout
/// of the named properties cannot answer: every such array is refused.
#[test]
fn an_array_with_a_named_property_takes_the_dispatcher() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    crate::gc::initialize_runtime_fixture();
    crate::object::js_get_global_this();
    let array = crate::array::js_array_from_f64([1.0, 2.0].as_ptr(), 2);
    unsafe {
        assert!(plain(js_nanbox_pointer(array as i64), "reverse", &[]).is_some());
        let array = crate::array::named_props::array_named_property_set(
            array,
            crate::string::static_key_atom(b"tag"),
            1.0,
        );
        assert!(!(*array).named.is_null());
        assert!(plain(js_nanbox_pointer(array as i64), "reverse", &[]).is_none());
        assert_eq!(crate::array::js_array_get_f64(array, 0), 2.0);
    }
}
