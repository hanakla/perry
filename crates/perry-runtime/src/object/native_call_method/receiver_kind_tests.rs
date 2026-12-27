//! The facts that the arms of the dispatch tower skip a receiver on.
use super::receiver_kind::ReceiverKind;
use crate::object::builtin_proto::reads_unchanged_builtins_only;
use crate::value::js_nanbox_pointer;

#[test]
fn the_kind_comes_from_the_tag_and_the_header() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    let string = crate::string::js_string_from_bytes(b"a longer string".as_ptr(), 15);
    for (value, kind) in [
        (1.5, ReceiverKind::Primitive),
        (
            f64::from_bits(crate::value::TAG_UNDEFINED),
            ReceiverKind::Primitive,
        ),
        (
            crate::value::js_nanbox_string(string as i64),
            ReceiverKind::Primitive,
        ),
        (
            f64::from_bits(crate::value::HANDLE_TAG | 7),
            ReceiverKind::Handle,
        ),
        (
            f64::from_bits(crate::value::POINTER_TAG),
            ReceiverKind::Handle,
        ),
        (
            js_nanbox_pointer(crate::object::js_object_alloc(0, 1) as i64),
            ReceiverKind::Object,
        ),
        (
            js_nanbox_pointer(crate::array::js_array_alloc(1) as i64),
            ReceiverKind::Array,
        ),
        (
            js_nanbox_pointer(crate::map::js_map_alloc(4) as i64),
            ReceiverKind::Collection,
        ),
        (
            js_nanbox_pointer(crate::set::js_set_alloc(4) as i64),
            ReceiverKind::Collection,
        ),
    ] {
        assert_eq!(ReceiverKind::of(value), kind, "{:#x}", value.to_bits());
    }
}

#[test]
fn a_receiver_with_a_property_of_its_own_reads_more_than_builtins() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    crate::gc::initialize_runtime_fixture();
    crate::object::js_get_global_this();
    let map = crate::map::js_map_alloc(4);
    let array = crate::array::js_array_from_f64([1.0, 2.0].as_ptr(), 2);
    let object = crate::object::js_object_alloc(0, 1);
    // SAFETY: the cells are live, and nothing collects.
    unsafe {
        assert!(reads_unchanged_builtins_only(1.5));
        assert!(reads_unchanged_builtins_only(js_nanbox_pointer(map as i64)));
        assert!(reads_unchanged_builtins_only(js_nanbox_pointer(
            array as i64
        )));
        assert!(!reads_unchanged_builtins_only(js_nanbox_pointer(
            object as i64
        )));
        assert!(!reads_unchanged_builtins_only(f64::from_bits(
            crate::value::TAG_NULL
        )));

        assert!(crate::object::cell_meta::cell_expando_ensure(map as usize).is_some());
        assert!(!reads_unchanged_builtins_only(js_nanbox_pointer(
            map as i64
        )));
        let array = crate::array::named_props::array_named_property_set(
            array,
            crate::string::static_key_atom(b"tag"),
            1.0,
        );
        assert!(!reads_unchanged_builtins_only(js_nanbox_pointer(
            array as i64
        )));
    }
}
