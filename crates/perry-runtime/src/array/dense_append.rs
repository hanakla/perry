//! Bulk append of a dense element run, and the two steps of an array literal
//! with a spread: its birth from a leading one, and the append of a value.
//! `list.push(...a)` is the same append, for a receiver that cannot tell.

use super::*;

/// Append the first `count` elements of `source` to `dest`, a hole as
/// `undefined`, and settle `dest`'s layout, dense prefix and barriers once for
/// the whole run. The state is the one `count` pushes reach. Allocates nothing.
///
/// # Safety
/// `dest` and `source` are distinct live, forwarding-resolved Array heads.
/// `count` elements are inside `source`'s store and fit in `dest`'s capacity
/// past its length.
pub(super) unsafe fn append_dense_run(
    dest: *mut ArrayHeader,
    source: *const ArrayHeader,
    count: u32,
) {
    let start = (*dest).length;
    let n = count as usize;
    debug_assert!(start + count <= (*dest).capacity && count <= (*source).capacity);
    if array_object_flags_resolved(dest) & crate::gc::GC_ARRAY_ELEMENT_SHAPE != 0 {
        // The element-shape proof is kept or revoked element by element.
        let from = array_elements_ptr(source) as *const u64;
        for i in 0..n {
            let bits = element_or_undefined(*from.add(i));
            let index = (*dest).length as usize;
            // GC_STORE_AUDIT(BARRIERED): note_array_slot records layout and
            // emits the write barrier before the slot becomes reachable.
            note_array_slot(dest, index, bits);
            (*dest).length += 1;
            ek_note_published(dest, index);
        }
        return;
    }
    crate::gc::satb_log_range(array_elements_ptr(dest).add(start as usize), n);
    write_dense_run(dest, source, count);
}

/// [`append_dense_run`] of all of `source`, after `dest` got the room for it.
/// Returns the head that holds the run, or `None`, with nothing changed, when
/// the pair needs the complete path: one array twice, a `dest` that is no
/// extensible dense Array, or a length no store has room for. May collect.
///
/// # Safety
/// `dest` and `source` are live, forwarding-resolved heads, and the elements
/// of `source` are what its iteration yields ([`dense_spread_source`]).
pub(super) unsafe fn append_growing(
    dest: *mut ArrayHeader,
    source: *const ArrayHeader,
) -> Option<*mut ArrayHeader> {
    let refusals =
        crate::gc::OBJ_FLAG_FROZEN | crate::gc::OBJ_FLAG_SEALED | crate::gc::OBJ_FLAG_NO_EXTEND;
    if std::ptr::eq(dest, source)
        || super::header::receiver_may_be_registered_exotic(dest)
        || array_object_flags_resolved(dest) & refusals != 0
        || (*dest).length > (*dest).capacity
    {
        return None;
    }
    let count = (*source).length;
    let wanted = (*dest)
        .length
        .checked_add(count)
        .filter(|&wanted| wanted <= super::alloc::ARRAY_MAX_CAPACITY)?;
    if wanted <= (*dest).capacity {
        append_dense_run(dest, source, count);
        return Some(dest);
    }
    let grown = super::push_pop::grow_backing::<false>(dest, wanted);
    if !grown.is_null() {
        append_dense_run(grown, source, count);
        return Some(grown);
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let source = scope.root_raw_const_ptr(source);
    let (grown, source) = source
        .across_const::<ArrayHeader, _>(|| super::push_pop::grow_backing::<true>(dest, wanted));
    append_dense_run(grown, clean_arr_ptr(source), count);
    Some(grown)
}

/// `arr.push(...source)` where the append is all `push` does: a plain Array
/// has no setter, descriptor or integrity level that one of the `Set`s of
/// 23.1.3.23 could meet. `None`, with nothing changed, for any other receiver.
/// Its length stays below 2^32, so the TypeError past 2^53 - 1 is not reached.
///
/// # Safety
/// `source` as in [`append_growing`]. `arr` may be any receiver word.
pub(super) unsafe fn push_run_if_plain(
    arr: *mut ArrayHeader,
    source: *const ArrayHeader,
) -> Option<*mut ArrayHeader> {
    append_growing(super::push_pop::direct_plain_push_receiver(arr)?, source)
}

/// [`append_dense_run`] into slots whose old words nobody can still hold.
///
/// # Safety
/// As [`append_dense_run`], and `dest` has no element-shape proof.
unsafe fn write_dense_run(dest: *mut ArrayHeader, source: *const ArrayHeader, count: u32) {
    use crate::gc::{
        GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_ALL_POINTERS, GC_LAYOUT_POINTER_FREE,
        GC_LAYOUT_STATE_MASK,
    };
    if count == 0 {
        return;
    }
    let start = (*dest).length;
    let new_length = start + count;
    let n = count as usize;
    let from = array_elements_ptr(source) as *const u64;
    let to = array_elements_ptr(dest).add(start as usize);
    let flags = array_object_flags_resolved(dest);
    let source_raw = array_object_flags_resolved(source) & GC_ARRAY_RAW_F64_LAYOUT != 0;
    if source_raw && flags & GC_LAYOUT_ALL_POINTERS == 0 {
        // Raw doubles are neither holes nor edges, and they weaken no claim
        // but the all-pointer one.
        // GC_STORE_AUDIT(POINTER_FREE): raw-f64 elements hold no heap edge.
        copy_words(from, to, n);
    } else {
        let (mut any_pointer, mut all_pointers, mut all_numbers) = (false, true, true);
        for i in 0..n {
            let mut bits = element_or_undefined(*from.add(i));
            let pointer = crate::gc::layout_pointer_bearing_bits(bits);
            any_pointer |= pointer;
            all_pointers &= pointer;
            match value_bits_to_number(bits) {
                Some(number) => bits = number.to_bits(),
                None => all_numbers = false,
            }
            // GC_STORE_AUDIT(BARRIERED): the run's layout and barrier are
            // settled below, before anything can allocate.
            std::ptr::write(to.add(i), bits);
        }
        if !all_numbers {
            clear_array_numeric_layout(dest);
        }
        let pointer_free = flags & GC_LAYOUT_STATE_MASK == GC_LAYOUT_POINTER_FREE;
        if pointer_free && start == 0 && all_pointers {
            crate::gc::layout_init_all_pointer_slots(dest.cast());
        } else if (pointer_free && any_pointer)
            || (flags & GC_LAYOUT_ALL_POINTERS != 0 && !all_pointers)
        {
            crate::gc::layout_mark_unknown(dest.cast());
        }
        if any_pointer && crate::gc::newborn_parent_needs_barrier(dest as usize) {
            crate::gc::runtime_write_barrier_newborn_slots(dest as usize, to, n);
        }
    }
    (*dest).length = new_length;
    let prefix = (*dest).ek_prefix;
    if prefix == start {
        ek_set_prefix(dest, prefix, new_length);
    }
    ek_debug_verify(dest);
}

/// Copy `n` words. A few of them go as two windows that may overlap, because
/// a loop of any width becomes the library call whose setup outweighs them.
///
/// # Safety
/// As `ptr::copy_nonoverlapping`.
#[inline(always)]
unsafe fn copy_words(from: *const u64, to: *mut u64, n: usize) {
    unsafe fn windows<const W: usize>(from: *const u64, to: *mut u64, n: usize) {
        let head = from.cast::<[u64; W]>().read();
        let tail = from.add(n - W).cast::<[u64; W]>().read();
        // GC_STORE_AUDIT(POINTER_FREE): the caller copies raw-f64 elements.
        to.cast::<[u64; W]>().write(head);
        to.add(n - W).cast::<[u64; W]>().write(tail);
    }
    match n {
        0 => {}
        1 => windows::<1>(from, to, n),
        2..=4 => windows::<2>(from, to, n),
        5..=8 => windows::<4>(from, to, n),
        // GC_STORE_AUDIT(POINTER_FREE): the caller copies raw-f64 elements.
        _ => std::ptr::copy_nonoverlapping(from, to, n),
    }
}

/// The value array iteration yields for an element word.
#[inline(always)]
fn element_or_undefined(bits: u64) -> u64 {
    if bits == crate::value::TAG_HOLE {
        crate::value::TAG_UNDEFINED
    } else {
        bits
    }
}

/// A fresh array holding the elements of `source`, with room for `extra` more.
/// `source` is what [`dense_spread_source`] answered, with nothing allocated
/// since.
pub(super) fn dense_spread_birth(source: *const ArrayHeader, extra: u32) -> *mut ArrayHeader {
    // SAFETY: `source` is a live, non-exotic Array head, so its length is
    // within its capacity. The first birth cannot collect; the second one can,
    // so the source is taken from its root below it.
    unsafe {
        let length = (*source).length;
        let capacity = length.saturating_add(extra);
        let young = js_array_try_alloc_tag_scanned_unfilled(capacity);
        if !young.is_null() {
            super::alloc::initialize_fresh_array_layout(young, true, false);
            fill_capacity_with_holes_from(young, length);
            write_dense_run(young, source, length);
            return young;
        }
        let scope = crate::gc::RuntimeHandleScope::new();
        let source = scope.root_raw_const_ptr(source);
        let (array, source) = source.across_const::<ArrayHeader, _>(|| js_array_alloc(capacity));
        write_dense_run(array, clean_arr_ptr(source), length);
        array
    }
}

/// The array a literal starts with when its first element is `...source`:
/// that spread's values, with room for the literal's `extra` other elements.
fn spread_first(source: f64, extra: u32) -> *mut ArrayHeader {
    if let Some(array) = dense_spread_source(source) {
        return dense_spread_birth(array, extra);
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let source = scope.root_nanbox_f64(source);
    let array = js_array_alloc(extra);
    js_array_spread_append(array, source.get_nanbox_f64())
}

crate::cteval!(pure);
// The iterator protocol can throw through the generated caller, so the test
// archives, which unwind, need the unwinding ABI (see `js_array_spread_append`).
#[cfg(panic = "abort")]
#[unsafe(no_mangle)]
pub extern "C" fn js_array_spread_first(source: f64, extra: u32) -> *mut ArrayHeader {
    spread_first(source, extra)
}

crate::cteval!(pure);
#[cfg(not(panic = "abort"))]
#[unsafe(no_mangle)]
pub extern "C-unwind" fn js_array_spread_first(source: f64, extra: u32) -> *mut ArrayHeader {
    spread_first(source, extra)
}

crate::cteval!(pure);
/// Append `value` to the array of a literal still being built. No program code
/// has seen that array, so it is an ordinary extensible one with no element
/// descriptor, and only the layout of the slot is in question.
///
/// # Safety
/// `array` is the current head of an array literal's accumulator.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn js_array_literal_push(
    array: *mut ArrayHeader,
    value: f64,
) -> *mut ArrayHeader {
    use crate::gc::{GC_ARRAY_ELEMENT_SHAPE, GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_ALL_POINTERS};
    debug_assert!(std::ptr::eq(clean_arr_ptr_mut(array), array));
    let length = (*array).length;
    let flags = array_object_flags_resolved(array);
    let claims = GC_ARRAY_RAW_F64_LAYOUT | GC_ARRAY_ELEMENT_SHAPE | GC_LAYOUT_ALL_POINTERS;
    // Every tagged word is a NaN.
    if !value.is_nan()
        && flags & claims == GC_ARRAY_RAW_F64_LAYOUT
        && length < (*array).capacity
        && (*array).ek_prefix == length
    {
        // GC_STORE_AUDIT(POINTER_FREE): a double over a hole, in an array that
        // already claims raw doubles: no edge appears or goes, no claim changes.
        std::ptr::write(array_elements_ptr(array).add(length as usize).cast(), value);
        (*array).length = length + 1;
        (*array).ek_prefix = length + 1;
        return array;
    }
    super::push_pop::js_array_push_f64_resolved(array, value)
}

/// `arr.push(...source)` for a receiver proven an Array whose `push` is the
/// realm's. The iteration is complete before the first element is pushed.
fn push_spread(arr: *mut ArrayHeader, source: f64) -> *mut ArrayHeader {
    if let Some(dense) = dense_spread_source(source) {
        // SAFETY: `dense` is a live head whose elements are its iteration.
        if let Some(head) = unsafe { push_run_if_plain(arr, dense) } {
            return head;
        }
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let arr = scope.root_raw_mut_ptr(arr);
    let (list, arr) =
        arr.across_mut::<ArrayHeader, _>(|| super::iterator::array_from_spread_value(source));
    js_array_push_list(arr, list)
}

crate::cteval!(pure);
/// Returns the (possibly reallocated) head of `arr`.
#[cfg(panic = "abort")]
#[unsafe(no_mangle)]
pub extern "C" fn js_array_push_spread(arr: *mut ArrayHeader, source: f64) -> *mut ArrayHeader {
    push_spread(arr, source)
}

crate::cteval!(pure);
/// Returns the (possibly reallocated) head of `arr`.
#[cfg(not(panic = "abort"))]
#[unsafe(no_mangle)]
pub extern "C-unwind" fn js_array_push_spread(
    arr: *mut ArrayHeader,
    source: f64,
) -> *mut ArrayHeader {
    push_spread(arr, source)
}
