//! Bulk append of a dense element run, and the two steps of an array literal
//! with a spread: its birth from a leading one, and the append of a value.
//! `list.push(...a)` is the same append, for a receiver that cannot tell.

use super::*;

/// Append `values` and then the first `count` elements of `source` to `dest`, a
/// hole as `undefined`. The state is the one as many pushes reach. Allocates
/// nothing.
///
/// # Safety
/// `dest` and `source` are distinct live, forwarding-resolved Array heads.
/// `count` elements are inside `source`'s store, and all that is appended fits
/// in `dest`'s capacity past its length. No value is a hole.
#[inline]
pub(super) unsafe fn append_dense_run(
    dest: *mut ArrayHeader,
    values: &[f64],
    source: *const ArrayHeader,
    count: u32,
) {
    debug_assert!(count <= (*source).capacity);
    let flags = array_object_flags_resolved(dest);
    let to = array_elements_ptr(dest).add((*dest).length as usize) as *mut u64;
    let added = values.len() + count as usize;
    if added == 0 {
        return;
    }
    let run = if flags & crate::gc::GC_ARRAY_ELEMENT_SHAPE == 0 && !crate::gc::satb_marking() {
        classify_run(values, source, count)
    } else {
        None
    };
    let Some(run) = run else {
        crate::gc::satb_log_range(to, added);
        return append_each_kind(dest, values, source, count);
    };
    settle_layout(dest, flags, run);
    store_run(dest, values, source, count);
}

/// [`append_dense_run`] for a run that [`classify_run`] does not describe, for an
/// array whose elements share a proven shape, and while a mark runs. The caller
/// owes that mark the words that the slots held.
///
/// # Safety
/// As [`append_dense_run`].
#[inline(never)]
unsafe fn append_each_kind(
    dest: *mut ArrayHeader,
    values: &[f64],
    source: *const ArrayHeader,
    count: u32,
) {
    append_words(dest, values.as_ptr().cast(), values.len() as u32);
    append_words(dest, array_elements_ptr(source) as *const u64, count);
}

/// Append `values` and all of `source` to `arr`, growing it at most once, when
/// `arr` is a plain extensible Array. For a `push` that is all it does
/// (23.1.3.23): such an array has no setter, descriptor or integrity level that
/// a `Set` could meet, and its length stays below 2^32. Returns the head that
/// holds the run, or `None`, with nothing changed, for any other receiver. May
/// collect.
///
/// # Safety
/// `source` is a live, forwarding-resolved head whose elements are what its
/// iteration yields ([`dense_spread_source`]). `arr` may be any receiver word.
/// No value is a hole.
#[inline]
pub(super) unsafe fn append_if_plain(
    arr: *mut ArrayHeader,
    values: &[f64],
    source: *const ArrayHeader,
) -> Option<*mut ArrayHeader> {
    let dest = plain_receiver(arr)?;
    if std::ptr::eq(dest, source) {
        return None;
    }
    let count = (*source).length;
    let wanted = (*dest).length as usize + values.len() + count as usize;
    if wanted > (*dest).capacity as usize {
        return grow_and_append(dest, wanted, values, source);
    }
    append_dense_run(dest, values, source, count);
    Some(dest)
}

/// [`append_if_plain`] for a plain `dest` without room for `wanted` elements.
#[inline(never)]
unsafe fn grow_and_append(
    dest: *mut ArrayHeader,
    wanted: usize,
    values: &[f64],
    source: *const ArrayHeader,
) -> Option<*mut ArrayHeader> {
    if wanted > super::alloc::ARRAY_MAX_CAPACITY as usize {
        return None;
    }
    let (wanted, count) = (wanted as u32, (*source).length);
    let grown = super::push_pop::grow_backing::<false>(dest, wanted);
    if !grown.is_null() {
        append_dense_run(grown, values, source, count);
        return Some(grown);
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let values = scope.root_nanbox_f64_slice(values);
    let source = scope.root_raw_const_ptr(source);
    let (grown, source) = source
        .across_const::<ArrayHeader, _>(|| super::push_pop::grow_backing::<true>(dest, wanted));
    let values: Vec<f64> = values.iter().map(|value| value.get_nanbox_f64()).collect();
    append_dense_run(grown, &values, clean_arr_ptr(source), count);
    Some(grown)
}

/// The live head of `arr` when it is a plain extensible Array. A property still
/// holds the head that its list had before it grew, so one forwarding edge is
/// followed before the complete resolver is asked.
#[inline(always)]
unsafe fn plain_receiver(arr: *mut ArrayHeader) -> Option<*mut ArrayHeader> {
    use crate::value::addr_class::try_read_gc_header;
    const REFUSALS: u16 =
        crate::gc::OBJ_FLAG_FROZEN | crate::gc::OBJ_FLAG_SEALED | crate::gc::OBJ_FLAG_NO_EXTEND;
    let mut head = arr;
    let mut header = try_read_gc_header(head as usize)?;
    if crate::gc_type_is_array!(header.obj_type)
        && header.gc_flags & crate::gc::GC_FLAG_FORWARDED != 0
    {
        head = crate::gc::forwarding_address(header).cast();
        header = try_read_gc_header(head as usize)?;
    }
    if !super::push_pop::takes_plain_push(head, header) {
        head = clean_owned_arr_ptr(arr).cast_mut();
        header = try_read_gc_header(head as usize)?;
        if !super::push_pop::takes_plain_push(head, header) {
            return None;
        }
    }
    (header._reserved & REFUSALS == 0).then_some(head)
}

/// What the elements of a run are, as far as an array's header tells it.
#[derive(Clone, Copy)]
enum Run {
    /// Numbers only.
    Numbers,
    /// Heap pointers only.
    Pointers,
    /// At least one pointer and one value that is none.
    Mixed,
    /// No pointer, but a value that is no number.
    Scalars,
}

/// What `values` and the first `count` elements of `source` are. `None` when
/// they cannot be copied as they are: there may be a hole, or a Number behind a
/// tag in a run without pointers.
///
/// # Safety
/// As [`append_dense_run`].
#[inline(always)]
unsafe fn classify_run(values: &[f64], source: *const ArrayHeader, count: u32) -> Option<Run> {
    use crate::gc::{
        layout_pointer_bearing_bits as is_pointer, GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_ALL_POINTERS,
    };
    let from = array_elements_ptr(source) as *const u64;
    let claims = element_claims(source, count);
    let all = |claim: u16, holds: fn(u64) -> bool| {
        values.iter().all(|value| holds(value.to_bits()))
            && (claims & claim != 0 || (0..count as usize).all(|i| holds(*from.add(i))))
    };
    // Every tagged word is a NaN.
    if all(GC_ARRAY_RAW_F64_LAYOUT, |bits| {
        !f64::from_bits(bits).is_nan()
    }) {
        Some(Run::Numbers)
    } else if all(GC_LAYOUT_ALL_POINTERS, is_pointer) {
        Some(Run::Pointers)
    } else if (*source).ek_prefix < count {
        None
    } else if !all(GC_ARRAY_RAW_F64_LAYOUT, |bits| !is_pointer(bits)) {
        // A tagged Number may stay one in an array that holds a pointer.
        Some(Run::Mixed)
    } else {
        let untagged =
            |bits| !f64::from_bits(bits).is_nan() || value_bits_to_number(bits).is_none();
        all(GC_ARRAY_RAW_F64_LAYOUT, untagged).then_some(Run::Scalars)
    }
}

/// The header flags of an array, `empty` or not, after it took `run`: those
/// that as many pushes leave.
#[inline(always)]
fn flags_after(flags: u16, empty: bool, run: Run) -> u16 {
    use crate::gc::{
        GC_ARRAY_RAW_F64_HOLES, GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_ALL_POINTERS,
        GC_LAYOUT_POINTER_FREE, GC_LAYOUT_SIDE_MASK, GC_LAYOUT_STATE_MASK,
    };
    // Without a layout state the collector tests every slot's tag.
    const LAYOUT: u16 = GC_LAYOUT_STATE_MASK | GC_LAYOUT_ALL_POINTERS;
    let unclaimed = flags & !(GC_ARRAY_RAW_F64_LAYOUT | GC_ARRAY_RAW_F64_HOLES);
    let pointer_free = flags & GC_LAYOUT_STATE_MASK == GC_LAYOUT_POINTER_FREE;
    let all_pointers = flags & GC_LAYOUT_ALL_POINTERS != 0;
    match run {
        Run::Numbers if all_pointers => flags & !LAYOUT,
        Run::Numbers => flags,
        Run::Pointers if pointer_free && empty => {
            (unclaimed & !LAYOUT) | GC_LAYOUT_SIDE_MASK | GC_LAYOUT_ALL_POINTERS
        }
        Run::Pointers if pointer_free => unclaimed & !LAYOUT,
        Run::Pointers => unclaimed,
        Run::Mixed if pointer_free || all_pointers => unclaimed & !LAYOUT,
        Run::Scalars if all_pointers => unclaimed & !LAYOUT,
        Run::Mixed | Run::Scalars => unclaimed,
    }
}

/// Give `dest`, whose flags are `flags`, those it has after it took `run`.
///
/// # Safety
/// `dest` is a live, forwarding-resolved Array head.
#[inline(always)]
unsafe fn settle_layout(dest: *mut ArrayHeader, flags: u16, run: Run) {
    let settled = flags_after(flags, (*dest).length == 0, run);
    if settled != flags {
        change_flags(dest, settled);
    }
}

/// # Safety
/// As [`settle_layout`].
#[cold]
#[inline(never)]
unsafe fn change_flags(dest: *mut ArrayHeader, flags: u16) {
    let header = dest.cast::<u8>().sub(crate::gc::GC_HEADER_SIZE);
    // GC_STORE_AUDIT(POINTER_FREE): scalar layout bits of the header.
    (*header.cast::<crate::gc::GcHeader>())._reserved = flags;
    crate::typed_feedback::invalidate_representation_change(dest as usize);
}

/// Store the run behind the elements of `dest`, whose header already describes
/// it.
///
/// # Safety
/// As [`append_dense_run`]. The run holds no hole.
#[inline(always)]
unsafe fn store_run(
    dest: *mut ArrayHeader,
    values: &[f64],
    source: *const ArrayHeader,
    count: u32,
) {
    let to = array_elements_ptr(dest).add((*dest).length as usize) as *mut u64;
    for (i, value) in values.iter().enumerate() {
        // GC_STORE_AUDIT(BARRIERED): `publish_run` covers every new slot.
        to.add(i).write(value.to_bits());
    }
    let from = array_elements_ptr(source) as *const u64;
    copy_words(from, to.add(values.len()), count as usize);
    publish_run(dest, values.len() as u32 + count);
}

/// Count the `added` words stored behind the elements of `dest` as elements,
/// with their barrier. Its header already describes them, and none is a hole.
///
/// # Safety
/// `dest` is a live, forwarding-resolved Array head with that many more words.
#[inline(always)]
unsafe fn publish_run(dest: *mut ArrayHeader, added: u32) {
    use crate::gc::{GC_LAYOUT_POINTER_FREE, GC_LAYOUT_STATE_MASK};
    let start = (*dest).length;
    (*dest).length = start + added;
    if (*dest).ek_prefix == start {
        (*dest).ek_prefix = start + added;
    }
    if array_object_flags_resolved(dest) & GC_LAYOUT_STATE_MASK != GC_LAYOUT_POINTER_FREE
        && crate::gc::newborn_parent_needs_barrier(dest as usize)
    {
        let slots = array_elements_ptr(dest).add(start as usize) as *const u64;
        crate::gc::runtime_write_barrier_newborn_slots(dest as usize, slots, added as usize);
    }
    ek_debug_verify(dest);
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

/// Append the `count` element words at `from`, whatever they are: a hole as
/// `undefined`, and a Number behind a tag as its double where the array claims
/// doubles. What the slots held is not logged for a running mark: those of a
/// newborn array may be uninitialized.
///
/// # Safety
/// `dest` is a live, forwarding-resolved Array head with room for the words.
unsafe fn append_words(dest: *mut ArrayHeader, from: *const u64, count: u32) {
    use crate::gc::{GC_ARRAY_RAW_F64_HOLES, GC_ARRAY_RAW_F64_LAYOUT};
    let n = count as usize;
    debug_assert!((*dest).length + count <= (*dest).capacity);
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
    let to = array_elements_ptr(dest).add((*dest).length as usize) as *mut u64;
    let mut raw = flags & (GC_ARRAY_RAW_F64_LAYOUT | GC_ARRAY_RAW_F64_HOLES) != 0;
    let (mut numbers, mut pointers) = (0, 0);
    for i in 0..n {
        let bits = element_or_undefined(*from.add(i));
        let number = value_bits_to_number(bits);
        // The first value that is no number ends that claim.
        raw &= number.is_some();
        numbers += usize::from(number.is_some());
        pointers += usize::from(crate::gc::layout_pointer_bearing_bits(bits));
        let word = number.filter(|_| raw).map_or(bits, f64::to_bits);
        // GC_STORE_AUDIT(BARRIERED): `publish_run`, before anything allocates.
        to.add(i).write(word);
    }
    let run = match (numbers, pointers) {
        (numbers, _) if numbers == n => Run::Numbers,
        (_, pointers) if pointers == n => Run::Pointers,
        (_, 0) => Run::Scalars,
        _ => Run::Mixed,
    };
    settle_layout(dest, flags, run);
    publish_run(dest, count);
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

/// A fresh array holding `values` and then the elements of `source`, with room
/// for `extra` more. `source` is what [`dense_spread_source`] answered, with
/// nothing allocated since.
pub(super) fn dense_spread_birth(
    values: &[f64],
    source: *const ArrayHeader,
    extra: u32,
) -> *mut ArrayHeader {
    use crate::gc::{GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_POINTER_FREE};
    // SAFETY: `source` is a live, non-exotic Array head, so its length is
    // within its capacity. The first birth cannot collect; the second one can,
    // so the operands are taken from their roots below it.
    unsafe {
        let (count, length) = (values.len() as u32, (*source).length);
        let filled = count.saturating_add(length);
        let capacity = filled.saturating_add(extra);
        let young = js_array_try_alloc_tag_scanned_unfilled(capacity);
        if !young.is_null() {
            fill_capacity_with_holes_from(young, filled);
            let empty = GC_LAYOUT_POINTER_FREE | GC_ARRAY_RAW_F64_LAYOUT;
            let Some(run) = classify_run(values, source, length) else {
                super::alloc::install_birth_layout(young, empty);
                append_each_kind(young, values, source, length);
                return young;
            };
            super::alloc::install_birth_layout(young, flags_after(empty, true, run));
            store_run(young, values, source, length);
            return young;
        }
        let scope = crate::gc::RuntimeHandleScope::new();
        let values = scope.root_nanbox_f64_slice(values);
        let source = scope.root_raw_const_ptr(source);
        let (array, source) = source.across_const::<ArrayHeader, _>(|| js_array_alloc(capacity));
        let values: Vec<f64> = values.iter().map(|value| value.get_nanbox_f64()).collect();
        append_dense_run(array, &values, clean_arr_ptr(source), length);
        array
    }
}

/// The array a literal starts with when its first spread is `...source`, after
/// `values`: those and that spread's values, with room for the literal's
/// `extra` other elements.
fn spread_first(values: &[f64], source: f64, extra: u32) -> *mut ArrayHeader {
    if let Some(array) = dense_spread_source(source) {
        return dense_spread_birth(values, array, extra);
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let source = scope.root_nanbox_f64(source);
    let values = scope.root_nanbox_f64_slice(values);
    let mut array = js_array_alloc(extra.saturating_add(values.len() as u32));
    for value in &values {
        array = js_array_push_f64(array, value.get_nanbox_f64());
    }
    js_array_spread_append(array, source.get_nanbox_f64())
}

/// The `count` values that generated code stored at `values`, null for none.
///
/// # Safety
/// The buffer is not written while the slice is in use.
unsafe fn stored_values<'a>(values: *const f64, count: u32) -> &'a [f64] {
    if count == 0 {
        &[]
    } else {
        std::slice::from_raw_parts(values, count as usize)
    }
}

crate::cteval!(pure);
// The iterator protocol can throw through the generated caller, so the test
// archives, which unwind, need the unwinding ABI (see `js_array_spread_append`).
#[cfg(panic = "abort")]
#[unsafe(no_mangle)]
pub extern "C" fn js_array_spread_first(
    values: *const f64,
    count: u32,
    source: f64,
    extra: u32,
) -> *mut ArrayHeader {
    // SAFETY: the caller's frame holds the buffer.
    spread_first(unsafe { stored_values(values, count) }, source, extra)
}

crate::cteval!(pure);
#[cfg(not(panic = "abort"))]
#[unsafe(no_mangle)]
pub extern "C-unwind" fn js_array_spread_first(
    values: *const f64,
    count: u32,
    source: f64,
    extra: u32,
) -> *mut ArrayHeader {
    // SAFETY: the caller's frame holds the buffer.
    spread_first(unsafe { stored_values(values, count) }, source, extra)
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
    append_words(array, &value.to_bits(), 1);
    array
}

/// `arr.push(..values, ...source)` for a receiver proven an Array whose `push`
/// is the realm's. The iteration is complete before the first element is
/// pushed.
fn push_spread(
    arr: *mut ArrayHeader,
    values: *const f64,
    count: u32,
    source: f64,
) -> *mut ArrayHeader {
    // SAFETY: the caller's frame holds the buffer.
    let values = unsafe { stored_values(values, count) };
    if let Some(dense) = dense_spread_source(source) {
        // SAFETY: `dense` is a live head whose elements are its iteration, and
        // no value is a hole.
        if let Some(head) = unsafe { append_if_plain(arr, values, dense) } {
            return head;
        }
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let arr = scope.root_raw_mut_ptr(arr);
    let list = spread_first(values, source, 0);
    js_array_push_list(arr.get_raw_mut_ptr::<ArrayHeader>(), list)
}

crate::cteval!(pure);
/// Returns the (possibly reallocated) head of `arr`.
#[cfg(panic = "abort")]
#[unsafe(no_mangle)]
pub extern "C" fn js_array_push_spread(
    arr: *mut ArrayHeader,
    values: *const f64,
    count: u32,
    source: f64,
) -> *mut ArrayHeader {
    push_spread(arr, values, count, source)
}

crate::cteval!(pure);
/// Returns the (possibly reallocated) head of `arr`.
#[cfg(not(panic = "abort"))]
#[unsafe(no_mangle)]
pub extern "C-unwind" fn js_array_push_spread(
    arr: *mut ArrayHeader,
    values: *const f64,
    count: u32,
    source: f64,
) -> *mut ArrayHeader {
    push_spread(arr, values, count, source)
}
