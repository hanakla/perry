//! The append grow entry shares push's GC-safe capacity replacement.
use super::*;

#[test]
fn append_growth_keeps_aliases_and_mixed_slots() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let original = js_array_alloc(4);
        let mut live = original;
        for i in 0..4 {
            live = js_array_push_f64(live, i as f64);
        }
        let value = crate::object::js_object_alloc(0, 0);
        let boxed = crate::value::js_nanbox_pointer(value as i64);
        let mut home = crate::value::js_nanbox_pointer(live as i64);
        home = js_array_append_set(home, 4.0, boxed, 1, home);
        live = (home.to_bits() & crate::value::POINTER_MASK) as *mut ArrayHeader;
        assert_ne!(live, original, "the fixture must exercise growth");
        assert_eq!(clean_arr_ptr_mut(original), live, "aliases follow growth");
        assert_eq!((*live).length, 5);
        for i in 0..4 {
            assert_eq!(js_array_get_f64(original, i), i as f64);
        }
        assert_eq!(js_array_get_f64(original, 4).to_bits(), boxed.to_bits());
        assert_eq!(
            array_object_flags_resolved(live) & crate::gc::GC_ARRAY_RAW_F64_LAYOUT,
            0
        );
        // A shape-free mixed layout still traces the newly appended child.
        let mut visited = Vec::new();
        let exact =
            crate::gc::layout_visit_pointer_slots_for_user(live as usize, 5, |i| visited.push(i));
        // UNKNOWN uses the collector's tag-scan fallback rather than a mask.
        if exact {
            assert!(visited.contains(&4));
        } else {
            assert_eq!(
                array_object_flags_resolved(live) & crate::gc::GC_LAYOUT_STATE_MASK,
                0
            );
        }
    }
}

#[test]
fn append_shared_continuation_updates_layout_before_publishing_length() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let arr = js_array_alloc(4);
        let object = crate::object::js_object_alloc(0, 0);
        let pointer = crate::value::js_nanbox_pointer(object as i64);
        let mut home = crate::value::js_nanbox_pointer(arr as i64);
        home = js_array_append_set(home, 0.0, pointer, 1, home);
        assert_eq!((*arr).length, 1);
        assert_ne!(
            array_object_flags_resolved(arr) & crate::gc::GC_LAYOUT_ALL_POINTERS,
            0
        );
        home = js_array_append_set(home, 1.0, 2.5, 1, home);
        assert_eq!((*arr).length, 2);
        assert_eq!(
            array_object_flags_resolved(arr) & crate::gc::GC_LAYOUT_ALL_POINTERS,
            0
        );
        assert_eq!(js_array_get_f64(arr, 0).to_bits(), pointer.to_bits());
        assert_eq!(js_array_get_f64(arr, 1), 2.5);
        js_array_append_set(home, 2.0, pointer, 1, home);
        assert_eq!((*arr).length, 3);
        assert_eq!(js_array_get_f64(arr, 2).to_bits(), pointer.to_bits());
    }
}

#[test]
fn append_heals_forwarding_without_replacing_a_rebound_home() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let arr = js_array_alloc(4);
        for i in 0..4 {
            js_array_push_f64(arr, i as f64);
        }
        let original = crate::value::js_nanbox_pointer(arr as i64);
        let replacement = crate::value::js_nanbox_pointer(js_array_alloc(4) as i64);
        let mut home = replacement;
        home = js_array_append_set(original, 4.0, 4.0, 1, home);
        assert_eq!(home.to_bits(), replacement.to_bits());
        let grown = clean_arr_ptr_mut(arr);
        assert_ne!(grown, arr, "fixture must exercise forwarding");
        assert_eq!((*grown).length, 5);
        home = original;
        home = js_array_append_set(original, 5.0, 5.0, 1, home);
        assert_eq!(
            home.to_bits(),
            crate::value::js_nanbox_pointer(grown as i64).to_bits()
        );
        assert_eq!((*grown).length, 6);
        assert_eq!(js_array_get_f64(arr, 5), 5.0);
    }
}

/// `js_array_fill_values` leaves a fresh array exactly as the same values
/// pushed one by one would: elements, length and the header's layout flags.
#[test]
fn fill_values_matches_one_push_per_value() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let object = crate::object::js_object_alloc(0, 0);
        let boxed = crate::value::js_nanbox_pointer(object as i64);
        for values in [
            vec![1.0, 2.5, -3.0],
            vec![1.0, boxed, 2.5, f64::from_bits(crate::value::TAG_UNDEFINED)],
            vec![boxed],
        ] {
            let n = values.len() as u32;
            let mut pushed = js_array_alloc(n);
            for v in &values {
                pushed = js_array_push_f64(pushed, *v);
            }
            let fresh = js_array_alloc(n);
            let filled = super::push_pop::js_array_fill_values(fresh, values.as_ptr(), n);
            assert_eq!(filled, fresh, "a fill never reallocates");
            assert_eq!((*filled).length, (*pushed).length);
            for i in 0..n {
                assert_eq!(
                    js_array_get_f64(filled, i).to_bits(),
                    js_array_get_f64(pushed, i).to_bits()
                );
            }
            assert_eq!(
                array_object_flags_resolved(filled),
                array_object_flags_resolved(pushed)
            );
        }
    }
}

#[test]
fn append_growth_with_spare_capacity_preserves_live_prefix_and_holes() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let mut arr = js_array_alloc(32);
        arr = js_array_push_f64(arr, 1.25);
        let object = crate::object::js_object_alloc(0, 0);
        let value = crate::value::js_nanbox_pointer(object as i64);
        arr = js_array_push_f64(arr, value);
        let alias = arr;
        let grown = js_array_grow(arr, 65);
        assert_ne!(grown, alias);
        assert_eq!((*grown).length, 2);
        assert_eq!((*grown).capacity, 65);
        assert_eq!(js_array_get_f64(alias, 0), 1.25);
        assert_eq!(js_array_get_f64(alias, 1).to_bits(), value.to_bits());
        for i in 2..(*grown).capacity as usize {
            assert_eq!(*array_elements_ptr(grown).add(i), crate::value::TAG_HOLE);
        }
    }
}

/// The arrays the test below starts from, each with room for three values:
/// an empty one, and those with the raw-f64-or-holes claim of `new Array(n)`:
/// over a hole, over a hole a Number has filled, and after a growth.
unsafe fn arrays_with_room() -> [(&'static str, *mut ArrayHeader); 4] {
    let filled = js_array_constructor_single(1.0);
    store_array_slot_resolved(filled, 0, 1.5, array_object_flags_resolved(filled));
    let births = [
        ("[]", js_array_alloc(4)),
        ("new Array(1)", js_array_constructor_single(1.0)),
        ("new Array(1), filled", filled),
        (
            "new Array(5), grown",
            js_array_grow(js_array_constructor_single(5.0), 8),
        ),
    ];
    for (i, (name, arr)) in births.into_iter().enumerate() {
        assert!((*arr).capacity - (*arr).length >= 3, "{name} has room");
        assert_eq!(
            array_object_flags_resolved(arr) & crate::gc::GC_ARRAY_RAW_F64_HOLES != 0,
            i != 0,
            "{name}: the holes claim"
        );
    }
    births
}

/// The short store of an append, and `push` with several arguments, leave
/// exactly the header and the words the complete slot-store protocol leaves,
/// for every kind the array may have before it and every kind of value: a
/// skipped note is one that would have changed nothing.
#[test]
fn append_in_capacity_leaves_what_the_complete_store_leaves() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe fn complete(arr: *mut ArrayHeader, value: f64) {
        let length = (*arr).length;
        store_array_slot_resolved(
            arr,
            length as usize,
            value,
            array_object_flags_resolved(arr),
        );
        (*arr).length = length + 1;
        ek_note_published(arr, length as usize);
    }
    unsafe fn assert_same(arr: *mut ArrayHeader, full: *mut ArrayHeader, what: &str) {
        assert_eq!(
            array_object_flags_resolved(arr),
            array_object_flags_resolved(full),
            "flags: {what}"
        );
        assert_eq!((*arr).length, (*full).length, "length: {what}");
        assert_eq!((*arr).ek_prefix, (*full).ek_prefix, "prefix: {what}");
        for i in 0..(*full).length as usize {
            assert_eq!(
                *array_elements_ptr(arr).add(i),
                *array_elements_ptr(full).add(i),
                "word {i}: {what}"
            );
        }
    }
    unsafe {
        let object = crate::object::js_object_alloc(0, 0);
        let text = b"a string past the inline limit";
        let string = crate::string::js_string_from_bytes(text.as_ptr(), text.len() as u32);
        let values = [
            1.5,
            -0.0,
            f64::NAN,
            f64::INFINITY,
            crate::value::js_nanbox_pointer(object as i64),
            crate::value::js_nanbox_string(string as i64),
            f64::from_bits(crate::value::TAG_UNDEFINED),
            f64::from_bits(crate::value::TAG_TRUE),
            f64::from_bits(crate::value::TAG_HOLE),
        ];
        // Every sequence of three values: the first two choose the state.
        for a in 0..values.len() {
            for b in 0..values.len() {
                for c in 0..values.len() {
                    let items = [values[a], values[b], values[c]];
                    let (short, full) = (arrays_with_room(), arrays_with_room());
                    let at_once = arrays_with_room();
                    for (i, (birth, full)) in full.into_iter().enumerate() {
                        let what = format!("{birth}, values {a} {b} {c}");
                        let (short, at_once) = (short[i].1, at_once[i].1);
                        for value in items {
                            let flags = array_object_flags_resolved(short);
                            append::append_in_capacity(short, (*short).length, value, flags);
                            complete(full, value);
                            assert_same(short, full, &what);
                        }
                        let head = js_array_push_variadic(at_once, items.as_ptr(), 3);
                        assert_eq!(head, at_once, "{what} fits");
                        assert_same(head, full, &format!("push of all: {what}"));
                    }
                }
            }
        }
    }
}
