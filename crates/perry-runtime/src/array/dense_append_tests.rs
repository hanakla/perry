//! The bulk append states what element-by-element pushes state.

use super::dense_append::{
    append_dense_run, dense_spread_birth, js_array_literal_push, js_array_push_spread,
    js_array_spread_literal, push_run_if_plain,
};
use super::*;
use crate::gc::{
    GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_ALL_POINTERS, GC_LAYOUT_POINTER_FREE, GC_LAYOUT_STATE_MASK,
};
use crate::value::{TAG_HOLE, TAG_NULL, TAG_UNDEFINED};

const CLAIMS: u16 = GC_ARRAY_RAW_F64_LAYOUT | GC_LAYOUT_ALL_POINTERS | GC_LAYOUT_STATE_MASK;

fn object() -> f64 {
    crate::value::js_nanbox_pointer(js_array_alloc(0) as i64)
}

fn kinds() -> Vec<Vec<f64>> {
    let (hole, null) = (f64::from_bits(TAG_HOLE), f64::from_bits(TAG_NULL));
    vec![
        vec![],
        vec![1.0, -0.0, f64::NAN],
        vec![object(), object()],
        vec![1.0, object()],
        vec![object(), 1.0],
        vec![null, 2.0],
        vec![1.0, hole, 3.0],
        vec![object(), hole],
    ]
}

fn build(values: &[f64], room: u32) -> *mut ArrayHeader {
    let mut array = js_array_alloc(values.len() as u32 + room);
    for &value in values {
        array = if value.to_bits() == TAG_HOLE {
            js_array_push_hole(array)
        } else {
            js_array_push_f64(array, value)
        };
    }
    array
}

unsafe fn words(array: *const ArrayHeader) -> Vec<u64> {
    let elements = array_elements_ptr(array) as *const u64;
    (0..(*array).length as usize)
        .map(|i| *elements.add(i))
        .collect()
}

unsafe fn state(array: *const ArrayHeader) -> (Vec<u64>, u16, u32) {
    let claims = array_object_flags_resolved(array) & CLAIMS;
    (words(array), claims, (*array).ek_prefix)
}

#[test]
fn a_run_leaves_the_state_of_as_many_pushes() {
    let _no_move = crate::gc::GcSuppressScope::new();
    let kinds = kinds();
    for start in &kinds {
        for run in &kinds {
            unsafe {
                let source = build(run, 0);
                let bulk = build(start, run.len() as u32);
                append_dense_run(bulk, source, (*source).length);
                let read: Vec<f64> = run
                    .iter()
                    .map(|v| match v.to_bits() {
                        TAG_HOLE => f64::from_bits(TAG_UNDEFINED),
                        _ => *v,
                    })
                    .collect();
                let mut pushed = build(start, run.len() as u32);
                for value in read {
                    pushed = js_array_push_f64(pushed, value);
                }
                assert_eq!(state(bulk), state(pushed), "{start:?} then {run:?}");
            }
        }
    }
}

#[test]
fn a_birth_copies_every_length() {
    let _no_move = crate::gc::GcSuppressScope::new();
    for n in 0..20 {
        let values: Vec<f64> = (0..n).map(|i| f64::from(i) + 0.5).collect();
        let born = dense_spread_birth(build(&values, 0), 1);
        let bits: Vec<u64> = values.iter().map(|v| v.to_bits()).collect();
        unsafe { assert_eq!(words(born), bits) };
    }
}

#[test]
fn a_literal_push_leaves_the_state_of_a_push() {
    let _no_move = crate::gc::GcSuppressScope::new();
    let kinds = kinds();
    // A number may also arrive as a tagged int32.
    let int32 = f64::from_bits(0x7FFE_0000_0000_0007);
    let undefined = f64::from_bits(TAG_UNDEFINED);
    let values = [1.5, -0.0, f64::NAN, int32, undefined, object()];
    for start in &kinds {
        for value in values {
            for room in [0, 1] {
                unsafe {
                    let literal = js_array_literal_push(build(start, room), value);
                    let pushed = js_array_push_f64(build(start, room), value);
                    assert_eq!(state(literal), state(pushed), "{start:?} then {value:?}");
                }
            }
        }
    }
}

#[test]
fn a_literal_birth_is_its_pushes() {
    let _no_move = crate::gc::GcSuppressScope::new();
    let (runs, values) = (
        kinds(),
        [vec![], vec![4.5], vec![object()], vec![2.0, object()]],
    );
    for run in &runs {
        for lead in &values {
            for trail in &values {
                unsafe {
                    let mut pushed = js_array_alloc(0);
                    for &value in lead.iter().chain(run).chain(trail) {
                        let hole = value.to_bits() == TAG_HOLE;
                        let value = if hole {
                            f64::from_bits(TAG_UNDEFINED)
                        } else {
                            value
                        };
                        pushed = js_array_push_f64(pushed, value);
                    }
                    let all: Vec<f64> = lead.iter().chain(trail).copied().collect();
                    let source = crate::value::js_nanbox_pointer(build(run, 0) as i64);
                    let (leads, trails) = (lead.len() as u32, trail.len() as u32);
                    let born = js_array_spread_literal(all.as_ptr(), leads, trails, source, 2);
                    assert_eq!(state(born), state(pushed), "{lead:?} {run:?} {trail:?}");
                    assert!((*born).capacity >= (*born).length + 2);
                    let slots = array_elements_ptr(born) as *const u64;
                    for i in (*born).length..(*born).capacity {
                        assert_eq!(*slots.add(i as usize), TAG_HOLE);
                    }
                }
            }
        }
    }
}

#[test]
fn a_run_of_numbers_or_objects_notes_no_slot() {
    let _no_move = crate::gc::GcSuppressScope::new();
    for run in [vec![1.0; 50], (0..50).map(|_| object()).collect()] {
        let source = build(&run, 0);
        let before = crate::object::TEST_LAYOUT_NOTE_SLOT_CALLS.with(std::cell::Cell::get);
        let born = dense_spread_birth(source, 1);
        let after = crate::object::TEST_LAYOUT_NOTE_SLOT_CALLS.with(std::cell::Cell::get);
        assert_eq!(after, before);
        let claims = unsafe { array_object_flags_resolved(born) } & CLAIMS;
        let numbers = GC_LAYOUT_POINTER_FREE | GC_ARRAY_RAW_F64_LAYOUT;
        assert_eq!(claims == numbers, run[0] == 1.0);
        assert_eq!(claims & GC_LAYOUT_ALL_POINTERS != 0, run[0] != 1.0);
    }
}

#[test]
fn a_pushed_spread_that_grows_the_list_leaves_the_state_of_as_many_pushes() {
    let _no_move = crate::gc::GcSuppressScope::new();
    let kinds = kinds();
    for start in &kinds {
        for run in &kinds {
            unsafe {
                let source = crate::value::js_nanbox_pointer(build(run, 0) as i64);
                let bulk = js_array_push_spread(build(start, 0), source);
                let mut pushed = build(start, 0);
                for &value in run {
                    let hole = value.to_bits() == TAG_HOLE;
                    let value = if hole {
                        f64::from_bits(TAG_UNDEFINED)
                    } else {
                        value
                    };
                    pushed = js_array_push_f64(pushed, value);
                }
                assert_eq!(state(bulk), state(pushed), "{start:?} then {run:?}");
            }
        }
    }
}

#[test]
fn a_receiver_that_can_tell_declines_the_run() {
    let _no_move = crate::gc::GcSuppressScope::new();
    unsafe {
        let source = build(&[1.0, 2.0], 0);
        assert!(push_run_if_plain(source, source).is_none());
        for flag in [
            crate::gc::OBJ_FLAG_FROZEN,
            crate::gc::OBJ_FLAG_SEALED,
            crate::gc::OBJ_FLAG_NO_EXTEND,
        ] {
            let list = build(&[7.0], 4);
            let header = list.cast::<u8>().sub(crate::gc::GC_HEADER_SIZE);
            (*header.cast::<crate::gc::GcHeader>())._reserved |= flag;
            assert!(push_run_if_plain(list, source).is_none());
            assert_eq!(words(list), [7.0f64.to_bits()]);
        }
    }
}
