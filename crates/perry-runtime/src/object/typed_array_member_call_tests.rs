//! A typed array method call runs the `%TypedArray%.prototype` builtin only
//! when `Get(recv, name)` selects it: `declared_method_receiver` (the
//! structure read behind `js_typed_array_subarray_call`, one check per link
//! against its declared layout) and the by-name
//! dispatcher's relinked-view arm (`relinked_byte_view_call`).
use super::{
    declared_method_receiver, js_typed_array_set_call, js_typed_array_subarray_call, SUBARRAY,
};
use crate::typedarray::{js_typed_array_new, KIND_INT16, KIND_INT32};
use crate::value::JSValue;

fn boxed<T>(ptr: *mut T) -> f64 {
    f64::from_bits(JSValue::pointer(ptr as *mut u8).bits())
}

#[test]
fn a_plain_typed_array_reads_the_builtin_from_structure() {
    let ta = js_typed_array_new(KIND_INT16 as i32, 4.0);
    let got = unsafe { declared_method_receiver(boxed(ta), &SUBARRAY) };
    assert_eq!(got, Some(ta));
}

#[test]
fn internal_bag_keys_keep_the_structural_answer() {
    // Reading `.buffer` of an owner gives it a bag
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
    let got = unsafe { declared_method_receiver(boxed(ta), &SUBARRAY) };
    assert_eq!(got, Some(ta));
}

#[test]
fn an_own_key_or_a_recorded_prototype_is_no_structural_answer() {
    let own = js_typed_array_new(KIND_INT16 as i32, 4.0);
    unsafe { crate::buffer::store::bag_set(own as usize, "subarray", 1.0, false) };
    assert_eq!(
        unsafe { declared_method_receiver(boxed(own), &SUBARRAY) },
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
        unsafe { declared_method_receiver(boxed(relinked), &SUBARRAY) },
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
        assert_eq!(unsafe { declared_method_receiver(recv, &SUBARRAY) }, None);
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

/// A plain `subarray` admits its receiver once, at a typed site and by name,
/// names the flattened owner and gives that owner no property bag: the view
/// needs no `ArrayBuffer` object, and a bag would cost every later call a walk
/// of its keys.
#[test]
fn a_plain_subarray_admits_its_receiver_once_and_materializes_nothing() {
    use crate::buffer::{header::test_byte_cell_proofs, store};
    let undef = f64::from_bits(crate::value::TAG_UNDEFINED);
    let addr = |v: f64| (v.to_bits() & crate::value::POINTER_MASK) as usize;
    for kind in [KIND_INT16, crate::typedarray::KIND_FLOAT64] {
        let ta = js_typed_array_new(kind as i32, 10.0);
        let size = crate::typedarray::elem_size_for_kind(kind) as u32;
        // The first call births the family of an unread kind.
        unsafe { js_typed_array_subarray_call(boxed(ta), 0.0, undef, 1) };
        let before = test_byte_cell_proofs();
        let outer = unsafe { js_typed_array_subarray_call(boxed(ta), 2.9, undef, 1) };
        assert_eq!(test_byte_cell_proofs() - before, 1, "typed site");
        let args = [-5.0, -1.0];
        let before = test_byte_cell_proofs();
        let inner =
            unsafe { super::try_declared_chain_call(outer, "subarray", args.as_ptr(), args.len()) };
        assert_eq!(test_byte_cell_proofs() - before, 1, "by name");
        let inner = addr(inner.expect("the builtin"));
        unsafe {
            assert_eq!(store::length(addr(outer)), 8);
            assert_eq!(store::length(inner), 4);
            assert_eq!(store::capacity(inner), 5 * size);
            assert_eq!(store::raw_link(inner), ta as usize);
            assert!(store::bag(ta as usize).is_null());
        }
    }
}

/// `set` admits its receiver and its source once each and copies between the
/// byte kinds and a Node `Buffer`, on either side, as between any other kinds.
#[test]
fn a_set_admits_each_operand_once() {
    use crate::buffer::{buffer_alloc, header::test_byte_cell_proofs, store};
    use crate::typedarray::{js_typed_array_get, js_typed_array_set_from, KIND_UINT8};
    let ta = js_typed_array_new(KIND_INT16 as i32, 4.0);
    let same = js_typed_array_new(KIND_INT16 as i32, 2.0);
    crate::typedarray::js_typed_array_set(same, 0, 300.0);
    unsafe { js_typed_array_set_call(boxed(ta), boxed(same), 0.0, 2) };
    let before = test_byte_cell_proofs();
    unsafe { js_typed_array_set_call(boxed(ta), boxed(same), 1.0, 2) };
    assert_eq!(test_byte_cell_proofs() - before, 2);
    assert_eq!(js_typed_array_get(ta, 1), 300.0);

    let bytes = js_typed_array_new(KIND_UINT8 as i32, 2.0);
    let buffer = buffer_alloc(2);
    unsafe { store::set_length(buffer as usize, 2) };
    let pair = crate::typedarray::js_typed_array_subarray(ta, 0, 0.0, 1, 2.0);
    js_typed_array_set_from(buffer.cast(), boxed(pair), 0.0);
    js_typed_array_set_from(bytes, boxed(buffer), 0.0);
    assert_eq!(crate::buffer::js_buffer_get(buffer, 1), 44);
    assert_eq!(js_typed_array_get(bytes, 1), 44.0);
}

/// A bag with other keys (`.buffer` was read, an expando) keeps the by-name
/// call direct; an own key of the called name does not.
#[test]
fn unrelated_bag_keys_keep_the_by_name_call_direct() {
    use crate::buffer::store;
    let ta = js_typed_array_new(KIND_INT16 as i32, 4.0);
    let direct = |name: &str| {
        let arg = 1.0;
        unsafe { super::try_declared_chain_call(boxed(ta), name, &arg, 1) }.is_some()
    };
    crate::buffer::ensure_buffer_ab_alias(ta as usize);
    unsafe { store::bag_set(ta as usize, "label", 1.0, false) };
    assert!(direct("subarray") && direct("at"));
    unsafe { store::bag_set(ta as usize, "at", 1.0, false) };
    assert!(direct("subarray") && !direct("at"));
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
    let position = SUBARRAY.position as usize;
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
            let got = |recv: f64| declared_method_receiver(recv, &SUBARRAY).is_some();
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
