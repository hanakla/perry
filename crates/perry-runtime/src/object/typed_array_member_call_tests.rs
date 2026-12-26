//! A typed array method call runs the `%TypedArray%.prototype` builtin only
//! when `Get(recv, name)` selects it: `declared_method_receiver` (the
//! structure read behind `js_typed_array_subarray_call`, one check per link
//! against its declared layout) and the by-name
//! dispatcher's relinked-view arm (`relinked_byte_view_call`).
use super::{
    declared_method_receiver, js_typed_array_subarray_call, plain_subarray, subarray_method,
};
use crate::typedarray::{js_typed_array_new, KIND_INT16, KIND_INT32};
use crate::value::JSValue;

fn boxed<T>(ptr: *mut T) -> f64 {
    f64::from_bits(JSValue::pointer(ptr as *mut u8).bits())
}

#[test]
fn a_plain_typed_array_reads_the_builtin_from_structure() {
    let ta = js_typed_array_new(KIND_INT16 as i32, 4.0);
    let got = unsafe { declared_method_receiver(boxed(ta), &subarray_method()) };
    assert_eq!(got, Some(ta));
}

#[test]
fn internal_bag_keys_keep_the_structural_answer() {
    // Materializing a view's `ArrayBuffer` (any `subarray`) gives it a bag
    // that holds internal keys only: `Get(recv, "subarray")` is unchanged.
    let ta = js_typed_array_new(KIND_INT16 as i32, 4.0);
    unsafe {
        crate::buffer::store::bag_set(
            ta as usize,
            crate::buffer::store::ARRAY_BUFFER_KEY,
            1.0,
            true,
        )
    };
    assert!(!unsafe { crate::buffer::store::bag(ta as usize) }.is_null());
    let got = unsafe { declared_method_receiver(boxed(ta), &subarray_method()) };
    assert_eq!(got, Some(ta));
}

#[test]
fn an_own_key_or_a_recorded_prototype_is_no_structural_answer() {
    let own = js_typed_array_new(KIND_INT16 as i32, 4.0);
    unsafe { crate::buffer::store::bag_set(own as usize, "subarray", 1.0, false) };
    assert_eq!(
        unsafe { declared_method_receiver(boxed(own), &subarray_method()) },
        None
    );

    let relinked = js_typed_array_new(KIND_INT32 as i32, 4.0);
    let proto = boxed(crate::object::js_object_alloc(0, 0));
    unsafe {
        crate::buffer::store::bag_set(
            relinked as usize,
            crate::buffer::store::PROTOTYPE_KEY,
            proto,
            true,
        )
    };
    assert_eq!(
        unsafe { declared_method_receiver(boxed(relinked), &subarray_method()) },
        None
    );
}

#[test]
fn other_receivers_are_no_structural_answer() {
    let object = boxed(crate::object::js_object_alloc(0, 0));
    let array = boxed(crate::array::js_array_alloc(2));
    for recv in [
        object,
        array,
        3.0,
        f64::from_bits(crate::value::TAG_UNDEFINED),
    ] {
        assert_eq!(
            unsafe { declared_method_receiver(recv, &subarray_method()) },
            None
        );
    }
}

#[test]
fn the_checked_subarray_entry_builds_the_view() {
    let ta = js_typed_array_new(KIND_INT16 as i32, 5.0);
    let undef = f64::from_bits(crate::value::TAG_UNDEFINED);
    let view = unsafe { js_typed_array_subarray_call(boxed(ta), 1.0, 3.0, 2) };
    let addr = (view.to_bits() & crate::value::POINTER_MASK) as *const _;
    assert_eq!(crate::typedarray::js_typed_array_length(addr), 2);
    let all = unsafe { js_typed_array_subarray_call(boxed(ta), undef, undef, 0) };
    let addr = (all.to_bits() & crate::value::POINTER_MASK) as *const _;
    assert_eq!(crate::typedarray::js_typed_array_length(addr), 5);
}

/// `plain_subarray` builds a view that names the flattened owner, and leaves
/// that owner without a materialized `ArrayBuffer`.
#[test]
fn a_plain_subarray_links_the_owner_and_materializes_nothing() {
    use crate::buffer::store;
    let undef = f64::from_bits(crate::value::TAG_UNDEFINED);
    for kind in [
        crate::typedarray::KIND_UINT8,
        KIND_INT16,
        crate::typedarray::KIND_FLOAT64,
    ] {
        let ta = js_typed_array_new(kind as i32, 10.0);
        let size = crate::typedarray::elem_size_for_kind(kind) as u32;
        let addr = |v: f64| (v.to_bits() & crate::value::POINTER_MASK) as usize;
        unsafe {
            let outer = plain_subarray(boxed(ta), 2.9, undef).unwrap();
            let inner = plain_subarray(outer, -5.0, -1.0).unwrap();
            assert_eq!(store::length(addr(outer)), 8);
            assert_eq!(store::length(addr(inner)), 4);
            assert_eq!(store::capacity(addr(inner)), 5 * size);
            assert_eq!(store::raw_link(addr(inner)), ta as usize);
            assert!(store::bag(ta as usize).is_null());
            for (begin, end, len) in [
                (f64::NAN, f64::INFINITY, 10),
                (f64::NEG_INFINITY, 3.0, 3),
                (7.0, 2.0, 0),
                (f64::INFINITY, undef, 0),
            ] {
                let view = plain_subarray(boxed(ta), begin, end).unwrap();
                assert_eq!(store::length(addr(view)), len, "{begin} {end}");
            }
        }
    }
}

/// Each condition of `plain_subarray` on the receiver and the arguments sends
/// the call to the complete path: a wrong admission would skip a program's own
/// key or a conversion, and no output would name the cause.
#[test]
fn an_observable_subarray_is_not_plain() {
    use crate::buffer::store;
    let undef = f64::from_bits(crate::value::TAG_UNDEFINED);
    let plain = |recv: f64, begin: f64| unsafe { plain_subarray(recv, begin, undef) }.is_some();
    let ta = js_typed_array_new(KIND_INT16 as i32, 4.0);
    assert!(plain(boxed(ta), 1.0));
    assert!(!plain(boxed(ta), f64::from_bits(crate::value::TAG_NULL)));
    assert!(!plain(
        boxed(ta),
        boxed(crate::object::js_object_alloc(0, 0))
    ));
    assert!(!plain(3.0, 1.0));
    assert!(!plain(boxed(crate::buffer::buffer_alloc(8)), 1.0));
    for key in ["subarray", "constructor", store::PROTOTYPE_KEY] {
        let own = js_typed_array_new(KIND_INT16 as i32, 4.0);
        unsafe { store::bag_set(own as usize, key, 1.0, false) };
        assert!(!plain(boxed(own), 1.0), "{key}");
    }
}

/// A kind whose family is unborn has a plain `subarray` although the realm
/// already binds its constructor. A program link on that constructor, which
/// births the family, or a new `%TypedArray%[@@species]` made through another kind
/// ends it: `@@species` is inherited through both. No step reads a string key of
/// `%TypedArray%`, so writing one need not end it.
#[test]
fn an_unborn_kind_sees_its_written_constructors() {
    use crate::object::BuiltinConstructorIdentity as I;
    use crate::typedarray::{species::realm_default, KIND_FLOAT32, KIND_FLOAT64};
    let _lock = crate::gc::global_side_table_test_lock();
    std::thread::Builder::new()
        .stack_size(16 << 20)
        .spawn(|| unsafe {
            crate::object::global_this::fetch_globals::core_realm_for_test();
            crate::object::ensure_typed_array_intrinsic();
            let unborn = |kind| super::kind_prototype(kind).is_none();
            let undef = f64::from_bits(crate::value::TAG_UNDEFINED);
            let plain = |kind: u8| {
                let ta = boxed(js_typed_array_new(kind.into(), 4.0));
                assert_eq!(super::realm_unwritten(kind), realm_default(kind));
                plain_subarray(ta, 1.0, undef).is_some()
            };
            let ctor = crate::array::intrinsic_constructor_addr_if_bound(I::Float64Array);
            assert_ne!(ctor, 0, "the realm binds the constructor of an unborn kind");
            assert!(plain(KIND_FLOAT32) && plain(KIND_FLOAT64));
            assert!(unborn(KIND_FLOAT64));
            crate::object::js_object_set_prototype_of(
                crate::value::js_nanbox_pointer(ctor as i64),
                f64::from_bits(crate::value::TAG_NULL),
            );
            assert!(!plain(KIND_FLOAT64));
            assert!(plain(KIND_FLOAT32));
            let descriptor = crate::object::js_object_alloc(0, 0);
            crate::object::js_object_set_field_by_name(descriptor, key("value"), 1.0);
            let (typed_array, _) = crate::object::ensure_typed_array_intrinsic();
            crate::object::js_object_define_property(
                crate::value::js_nanbox_pointer(typed_array as i64),
                crate::value::js_nanbox_pointer(crate::symbol::well_known_symbol("species") as i64),
                crate::value::js_nanbox_pointer(descriptor as i64),
            );
            assert!(unborn(KIND_FLOAT32), "the write birthed Float32Array");
            assert!(!plain(KIND_FLOAT32), "the write left the short path open");
        })
        .unwrap()
        .join()
        .unwrap();
}

fn key(name: &str) -> *const crate::StringHeader {
    crate::string::js_string_from_bytes(name.as_ptr(), name.len() as u32)
}

fn object(value: f64) -> *mut crate::object::ObjectHeader {
    (value.to_bits() & crate::value::POINTER_MASK) as *mut crate::object::ObjectHeader
}

#[test]
fn the_declared_position_is_the_subarray_key() {
    use crate::object::runtime_layouts as rl;
    let position = subarray_method().position as usize;
    let (atom, ..) = rl::TYPED_ARRAY_PROTOTYPE::ATOMS[position];
    assert_eq!(
        unsafe { crate::object::layout_desc::atom_bytes(atom) },
        Some(&b"subarray"[..])
    );
    assert_eq!(
        rl::declared_key(rl::TYPED_ARRAY_PROTOTYPE::ATOMS, b"subarray"),
        rl::DeclaredKey::Method
    );
}

/// Born prototypes are read at their declared positions: untouched, the
/// builtin; an own `subarray` on the kind prototype, a replaced
/// `%TypedArray%.prototype.subarray` or a key list that no longer matches the
/// declaration is no structural answer.
#[test]
fn born_prototypes_are_read_at_their_declared_positions() {
    let _lock = crate::gc::global_side_table_test_lock();
    std::thread::Builder::new()
        .stack_size(16 << 20)
        .spawn(|| unsafe {
            crate::object::js_get_global_this();
            let scope = crate::gc::RuntimeHandleScope::new();
            let a = scope.root_nanbox_f64(boxed(js_typed_array_new(KIND_INT16 as i32, 4.0)));
            let b = scope.root_nanbox_f64(boxed(js_typed_array_new(KIND_INT32 as i32, 4.0)));
            let int16_proto = scope.root_nanbox_f64(crate::object::js_object_get_prototype_of(
                a.get_nanbox_f64(),
            ));
            let int32_proto = crate::object::js_object_get_prototype_of(b.get_nanbox_f64());
            let ta_proto =
                scope.root_nanbox_f64(crate::object::js_object_get_prototype_of(int32_proto));
            assert_ne!(super::kind_prototype(KIND_INT16), None, "born");
            assert_ne!(super::typed_array_prototype(), None, "born");
            let got = |recv: f64| declared_method_receiver(recv, &subarray_method()).is_some();
            assert!(
                got(a.get_nanbox_f64()) && got(b.get_nanbox_f64()),
                "untouched born chain"
            );
            // Uint8Array.prototype declares four more keys (toBase64, ...).
            let c = scope.root_nanbox_f64(boxed(js_typed_array_new(
                crate::typedarray::KIND_UINT8 as i32,
                4.0,
            )));
            crate::object::js_object_get_prototype_of(c.get_nanbox_f64());
            assert!(got(c.get_nanbox_f64()), "untouched born Uint8Array chain");

            // An own `subarray` on Int16Array.prototype shadows the builtin.
            let original = crate::object::js_object_get_field_by_name(
                object(ta_proto.get_nanbox_f64()),
                key("subarray"),
            );
            let original = scope.root_nanbox_f64(f64::from_bits(original.bits()));
            crate::object::js_object_set_field_by_name(
                object(int16_proto.get_nanbox_f64()),
                key("subarray"),
                1.0,
            );
            assert!(
                !got(a.get_nanbox_f64()),
                "own subarray on the kind prototype"
            );
            assert!(got(b.get_nanbox_f64()), "another kind is untouched");
            // Deleted again: the builtin, by the generic call when the key
            // list keeps a trace of the delete.
            crate::object::js_object_delete_field(
                object(int16_proto.get_nanbox_f64()),
                key("subarray"),
            );
            let view = js_typed_array_subarray_call(a.get_nanbox_f64(), 1.0, 4.0, 2);
            let addr = (view.to_bits() & crate::value::POINTER_MASK) as *const _;
            assert_eq!(
                crate::typedarray::js_typed_array_length(addr),
                3,
                "the builtin again"
            );

            // A replaced %TypedArray%.prototype.subarray.
            crate::object::js_object_set_field_by_name(
                object(ta_proto.get_nanbox_f64()),
                key("subarray"),
                2.0,
            );
            assert!(!got(b.get_nanbox_f64()), "replaced");
            crate::object::js_object_set_field_by_name(
                object(ta_proto.get_nanbox_f64()),
                key("subarray"),
                original.get_nanbox_f64(),
            );
            assert!(got(b.get_nanbox_f64()), "the builtin again");

            // A key list that no longer matches the declaration (an earlier
            // key deleted): no structural answer; the generic call decides.
            crate::object::js_object_delete_field(
                object(ta_proto.get_nanbox_f64()),
                key("entries"),
            );
            assert!(!got(b.get_nanbox_f64()), "positions moved");
            let view = js_typed_array_subarray_call(a.get_nanbox_f64(), 1.0, 3.0, 2);
            let addr = (view.to_bits() & crate::value::POINTER_MASK) as *const _;
            assert_eq!(
                crate::typedarray::js_typed_array_length(addr),
                2,
                "the generic call"
            );
        })
        .unwrap()
        .join()
        .unwrap();
}
