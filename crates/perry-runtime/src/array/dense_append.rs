//! Bulk append of a dense element run, and the two steps of an array literal
//! with a spread: its birth from a leading one, and the append of a value.
//! `list.push(...a)` is the same append, for a receiver that cannot tell.

use super::*;

/// Append the first `count` elements of `source` to `dest`, a hole as
/// `undefined`. The state is the one `count` pushes reach. Allocates nothing.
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
    debug_assert!(count <= (*source).capacity);
    let from = array_elements_ptr(source) as *const u64;
    let to = array_elements_ptr(dest).add((*dest).length as usize);
    crate::gc::satb_log_range(to, count as usize);
    append_words(dest, from, count, element_claims(source, count));
}

/// Append all of `source` to `arr`, growing it at most once, where that is all
/// a `push` or a literal's element does: a plain extensible Array has no
/// setter, descriptor or integrity level that one of the `Set`s of 23.1.3.23
/// could meet. Its length stays below 2^32, so the TypeError past 2^53 - 1 is
/// not reached. Returns the head that holds the run, or `None`, with nothing
/// changed, for any other receiver. May collect.
///
/// # Safety
/// `source` is a live, forwarding-resolved head whose elements are what its
/// iteration yields ([`dense_spread_source`]). `arr` may be any receiver word.
pub(super) unsafe fn append_if_plain(
    arr: *mut ArrayHeader,
    source: *const ArrayHeader,
) -> Option<*mut ArrayHeader> {
    if let Some(head) = append_matching_run(arr, source) {
        return Some(head);
    }
    let refusals =
        crate::gc::OBJ_FLAG_FROZEN | crate::gc::OBJ_FLAG_SEALED | crate::gc::OBJ_FLAG_NO_EXTEND;
    // A property still holds the head that its list had before it grew.
    let dest = super::push_pop::direct_plain_push_receiver(arr).or_else(|| {
        super::push_pop::direct_plain_push_receiver(clean_owned_arr_ptr(arr).cast_mut())
    })?;
    if std::ptr::eq(dest, source) || array_object_flags_resolved(dest) & refusals != 0 {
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

/// [`append_if_plain`] for a run that fits and leaves the header of the list as
/// it is: numbers onto a list without pointers, pointers onto a list of them,
/// or anything but a hole onto a list that claims nothing. Declines every other
/// run with nothing changed. Never collects.
///
/// # Safety
/// As [`append_if_plain`].
#[inline(always)]
unsafe fn append_matching_run(
    arr: *mut ArrayHeader,
    source: *const ArrayHeader,
) -> Option<*mut ArrayHeader> {
    use crate::gc::{
        GC_ARRAY_RAW_F64_HOLES, GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_ALL_POINTERS,
        GC_LAYOUT_POINTER_FREE, GC_LAYOUT_SIDE_MASK, GC_LAYOUT_STATE_MASK,
    };
    const NUMERIC: u16 = GC_ARRAY_RAW_F64_LAYOUT | GC_ARRAY_RAW_F64_HOLES;
    const POINTERS: u16 = GC_LAYOUT_SIDE_MASK | GC_LAYOUT_ALL_POINTERS;
    let mut dest = arr;
    let mut header = crate::value::addr_class::try_read_gc_header(dest as usize)?;
    if header.gc_flags & crate::gc::GC_FLAG_FORWARDED != 0
        && crate::gc_type_is_array!(header.obj_type)
    {
        dest = crate::gc::forwarding_address(header).cast();
        header = crate::value::addr_class::try_read_gc_header(dest as usize)?;
    }
    let flags = header._reserved;
    let refusals = crate::gc::OBJ_FLAG_FROZEN
        | crate::gc::OBJ_FLAG_SEALED
        | crate::gc::OBJ_FLAG_NO_EXTEND
        | crate::gc::GC_ARRAY_ELEMENT_SHAPE;
    if crate::gc_type_is_not_array!(header.obj_type)
        || header.gc_flags & crate::gc::GC_FLAG_FORWARDED != 0
        || flags & refusals != 0
        || !(*dest).named.is_null()
        || super::array_index_fast_path_invalid_for(flags)
        || std::ptr::eq(dest, source)
        || crate::gc::satb_marking()
    {
        return None;
    }
    let (start, count) = ((*dest).length, (*source).length);
    // The capacity of an Array leaves room for this sum in a `u32`.
    if start > (*dest).capacity || count > (*dest).capacity - start {
        return None;
    }
    let from = array_elements_ptr(source) as *const u64;
    let n = count as usize;
    let claims = element_claims(source, count);
    let mut words = (0..n).map(|i| *from.add(i));
    let layout = flags & (GC_LAYOUT_STATE_MASK | GC_LAYOUT_ALL_POINTERS);
    let keeps_layout = match layout {
        // Every tagged word is a NaN.
        GC_LAYOUT_POINTER_FREE => {
            claims & GC_ARRAY_RAW_F64_LAYOUT != 0
                || words.all(|bits| !f64::from_bits(bits).is_nan())
        }
        _ if flags & NUMERIC != 0 => false,
        POINTERS => {
            claims & GC_LAYOUT_ALL_POINTERS != 0
                || words.all(crate::gc::layout_pointer_bearing_bits)
        }
        0 => (*source).ek_prefix >= count,
        _ => false,
    };
    if !keeps_layout {
        return None;
    }
    let to = array_elements_ptr(dest).add(start as usize) as *mut u64;
    copy_words(from, to, n);
    (*dest).length = start + count;
    if (*dest).ek_prefix == start {
        (*dest).ek_prefix = start + count;
    }
    if layout != GC_LAYOUT_POINTER_FREE && crate::gc::newborn_parent_needs_barrier(dest as usize) {
        crate::gc::runtime_write_barrier_newborn_slots(dest as usize, to, n);
    }
    ek_debug_verify(dest);
    Some(dest)
}

/// What the header of `source` proves about its first `count` elements: raw
/// doubles, only pointers, or nothing (0). The all-pointer claim tells the
/// collector what to visit; only the dense prefix proves that no element is a
/// hole.
unsafe fn element_claims(source: *const ArrayHeader, count: u32) -> u16 {
    use crate::gc::{GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_ALL_POINTERS};
    let flags = array_object_flags_resolved(source);
    if (*source).ek_prefix >= count {
        flags & (GC_ARRAY_RAW_F64_LAYOUT | GC_LAYOUT_ALL_POINTERS)
    } else {
        flags & GC_ARRAY_RAW_F64_LAYOUT
    }
}

/// Copy `n` words. A few of them go as two windows that may overlap,
/// because a loop of any width becomes the library call whose setup
/// outweighs them. The caller owes the slots their layout and their barrier.
///
/// # Safety
/// As `ptr::copy_nonoverlapping`.
#[inline(always)]
unsafe fn copy_words(from: *const u64, to: *mut u64, n: usize) {
    unsafe fn windows<const W: usize>(from: *const u64, to: *mut u64, n: usize) {
        let head = from.cast::<[u64; W]>().read();
        let tail = from.add(n - W).cast::<[u64; W]>().read();
        // GC_STORE_AUDIT(BARRIERED): the caller ends with the barrier.
        to.cast::<[u64; W]>().write(head);
        to.add(n - W).cast::<[u64; W]>().write(tail);
    }
    match n {
        0 => {}
        1 => windows::<1>(from, to, n),
        2..=4 => windows::<2>(from, to, n),
        5..=8 => windows::<4>(from, to, n),
        // GC_STORE_AUDIT(BARRIERED): the caller ends with the barrier.
        _ => std::ptr::copy_nonoverlapping(from, to, n),
    }
}

/// Append the `count` element words at `from`, which `claims` describes as
/// [`element_claims`] does. The layout, the dense prefix and the barrier are
/// settled once for the run. What the slots held is not logged for a running
/// mark: those of a newborn array may be uninitialized.
///
/// # Safety
/// As [`append_dense_run`].
unsafe fn append_words(dest: *mut ArrayHeader, from: *const u64, count: u32, claims: u16) {
    use crate::gc::{
        GC_ARRAY_RAW_F64_HOLES, GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_ALL_POINTERS,
        GC_LAYOUT_POINTER_FREE, GC_LAYOUT_SIDE_MASK, GC_LAYOUT_STATE_MASK,
    };

    let start = (*dest).length;
    let n = count as usize;
    debug_assert!(start + count <= (*dest).capacity);
    let flags = array_object_flags_resolved(dest);
    if flags & crate::gc::GC_ARRAY_ELEMENT_SHAPE != 0 {
        // The element-shape proof is kept or revoked element by element.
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
    if count == 0 {
        return;
    }
    let to = array_elements_ptr(dest).add(start as usize) as *mut u64;
    let pointers = claims & GC_LAYOUT_ALL_POINTERS != 0;
    let (mut any_pointer, mut all_pointers, mut all_numbers) = (pointers, pointers, !pointers);
    if claims != 0 {
        copy_words(from, to, n);
    } else {
        all_pointers = true;
        for i in 0..n {
            let bits = element_or_undefined(*from.add(i));
            let pointer = crate::gc::layout_pointer_bearing_bits(bits);
            any_pointer |= pointer;
            all_pointers &= pointer;
            all_numbers &= value_bits_to_number(bits).is_some();
            let value = f64::from_bits(bits);
            let word = canonicalize_array_numeric_store_value_from_flags(flags, value).to_bits();
            // GC_STORE_AUDIT(BARRIERED): the barrier below, before anything
            // can allocate.
            to.add(i).write(word);
        }
    }

    // Clearing the layout state makes the collector test every slot's tag.
    let layout = GC_LAYOUT_STATE_MASK | GC_LAYOUT_ALL_POINTERS;
    let pointer_free = flags & GC_LAYOUT_STATE_MASK == GC_LAYOUT_POINTER_FREE;
    let mut settled = flags;
    if !all_numbers {
        settled &= !(GC_ARRAY_RAW_F64_LAYOUT | GC_ARRAY_RAW_F64_HOLES);
    }
    if pointer_free && start == 0 && all_pointers {
        settled = (settled & !layout) | GC_LAYOUT_SIDE_MASK | GC_LAYOUT_ALL_POINTERS;
    } else if (pointer_free && any_pointer)
        || (flags & GC_LAYOUT_ALL_POINTERS != 0 && !all_pointers)
    {
        settled &= !layout;
    }
    if settled != flags {
        let header = dest.cast::<u8>().sub(crate::gc::GC_HEADER_SIZE);
        // GC_STORE_AUDIT(POINTER_FREE): scalar layout bits of the header.
        (*header.cast::<crate::gc::GcHeader>())._reserved = settled;
        crate::typed_feedback::invalidate_representation_change(dest as usize);
    }
    if any_pointer && crate::gc::newborn_parent_needs_barrier(dest as usize) {
        crate::gc::runtime_write_barrier_newborn_slots(dest as usize, to, n);
    }
    (*dest).length = start + count;
    let prefix = (*dest).ek_prefix;
    if prefix == start {
        ek_set_prefix(dest, prefix, start + count);
    }
    ek_debug_verify(dest);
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
            let from = array_elements_ptr(source) as *const u64;
            append_words(young, from, length, element_claims(source, length));
            return young;
        }
        let scope = crate::gc::RuntimeHandleScope::new();
        let source = scope.root_raw_const_ptr(source);
        let (array, source) = source.across_const::<ArrayHeader, _>(|| js_array_alloc(capacity));
        append_dense_run(array, clean_arr_ptr(source), length);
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
    if (*array).length >= (*array).capacity {
        return super::push_pop::js_array_push_f64_resolved(array, value);
    }
    let length = (*array).length;
    let claims = GC_ARRAY_RAW_F64_LAYOUT | GC_ARRAY_ELEMENT_SHAPE | GC_LAYOUT_ALL_POINTERS;
    let numbers = array_object_flags_resolved(array) & claims == GC_ARRAY_RAW_F64_LAYOUT;
    // Every tagged word is a NaN.
    if numbers && !value.is_nan() && (*array).ek_prefix == length {
        // GC_STORE_AUDIT(POINTER_FREE): a double over a hole, in an array that
        // already claims raw doubles: no edge appears or goes, no claim changes.
        std::ptr::write(array_elements_ptr(array).add(length as usize).cast(), value);
        (*array).length = length + 1;
        (*array).ek_prefix = length + 1;
        return array;
    }
    append_words(array, &value.to_bits(), 1, 0);
    array
}

/// `arr.push(...source)` for a receiver proven an Array whose `push` is the
/// realm's. The iteration is complete before the first element is pushed.
fn push_spread(arr: *mut ArrayHeader, source: f64) -> *mut ArrayHeader {
    if let Some(dense) = dense_spread_source(source) {
        // SAFETY: `dense` is a live head whose elements are its iteration.
        if let Some(head) = unsafe { append_if_plain(arr, dense) } {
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
