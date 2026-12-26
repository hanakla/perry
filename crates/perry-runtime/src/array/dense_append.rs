//! Bulk append of a dense element run, and the two steps of an array literal
//! with a spread: its birth around the first one, and the append of a value.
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

/// What a run of element words holds: the claims of its array follow from it.
#[derive(Clone, Copy)]
struct Run {
    any_pointer: bool,
    all_pointers: bool,
    all_numbers: bool,
}

impl Run {
    const EMPTY: Self = Self {
        any_pointer: false,
        all_pointers: true,
        all_numbers: true,
    };
    const NUMBERS: Self = Self {
        all_pointers: false,
        ..Self::EMPTY
    };
    const POINTERS: Self = Self {
        any_pointer: true,
        all_pointers: true,
        all_numbers: false,
    };

    #[inline(always)]
    fn and(self, other: Self) -> Self {
        Self {
            any_pointer: self.any_pointer | other.any_pointer,
            all_pointers: self.all_pointers & other.all_pointers,
            all_numbers: self.all_numbers & other.all_numbers,
        }
    }

    /// Notes one element word and returns the word to store for it.
    #[inline(always)]
    fn note(&mut self, bits: u64) -> u64 {
        let pointer = crate::gc::layout_pointer_bearing_bits(bits);
        self.any_pointer |= pointer;
        self.all_pointers &= pointer;
        match value_bits_to_number(bits) {
            Some(number) => number.to_bits(),
            None => {
                self.all_numbers = false;
                bits
            }
        }
    }

    /// The header word of an array with word `flags` and `start` elements
    /// once this run follows them. Clearing the layout state makes the
    /// collector test every slot's tag.
    #[inline(always)]
    fn settle(self, flags: u16, start: u32) -> u16 {
        use crate::gc::{
            GC_ARRAY_RAW_F64_HOLES, GC_ARRAY_RAW_F64_LAYOUT, GC_LAYOUT_ALL_POINTERS,
            GC_LAYOUT_POINTER_FREE, GC_LAYOUT_SIDE_MASK, GC_LAYOUT_STATE_MASK,
        };
        let layout = GC_LAYOUT_STATE_MASK | GC_LAYOUT_ALL_POINTERS;
        let mut settled = flags;
        if !self.all_numbers {
            settled &= !(GC_ARRAY_RAW_F64_LAYOUT | GC_ARRAY_RAW_F64_HOLES);
        }
        let pointer_free = flags & GC_LAYOUT_STATE_MASK == GC_LAYOUT_POINTER_FREE;
        if pointer_free && start == 0 && self.any_pointer && self.all_pointers {
            settled = (settled & !layout) | GC_LAYOUT_SIDE_MASK | GC_LAYOUT_ALL_POINTERS;
        } else if (pointer_free && self.any_pointer)
            || (flags & GC_LAYOUT_ALL_POINTERS != 0 && !self.all_pointers)
        {
            settled &= !layout;
        }
        settled
    }
}

/// Write `lead`, the first `count` elements of `source`, a hole as `undefined`,
/// and `trail` to `to`, let `settle_layout` write the layout of `array` for
/// them, then remember their edges. The functions that store are nested, so no
/// other caller can leave the barrier out.
///
/// # Safety
/// `count` elements are inside `source`'s store. `to` points at as many slots
/// of `array`, another array, as there are words. Nothing in `settle_layout`
/// allocates.
#[inline(always)]
unsafe fn write_run(
    array: *mut ArrayHeader,
    to: *mut u64,
    lead: &[f64],
    source: *const ArrayHeader,
    count: u32,
    trail: &[f64],
    settle_layout: impl FnOnce(Run),
) {
    /// Copy `n` words. A few of them go as two windows that may overlap,
    /// because a loop of any width becomes the library call whose setup
    /// outweighs them.
    ///
    /// # Safety
    /// As `ptr::copy_nonoverlapping`.
    #[inline(always)]
    unsafe fn copy_words(from: *const u64, to: *mut u64, n: usize) {
        unsafe fn windows<const W: usize>(from: *const u64, to: *mut u64, n: usize) {
            let head = from.cast::<[u64; W]>().read();
            let tail = from.add(n - W).cast::<[u64; W]>().read();
            // GC_STORE_AUDIT(BARRIERED): `write_run` ends with the barrier.
            to.cast::<[u64; W]>().write(head);
            to.add(n - W).cast::<[u64; W]>().write(tail);
        }
        match n {
            0 => {}
            1 => windows::<1>(from, to, n),
            2..=4 => windows::<2>(from, to, n),
            5..=8 => windows::<4>(from, to, n),
            // GC_STORE_AUDIT(BARRIERED): `write_run` ends with the barrier.
            _ => std::ptr::copy_nonoverlapping(from, to, n),
        }
    }

    #[inline(always)]
    unsafe fn write_elements(source: *const ArrayHeader, to: *mut u64, count: u32) -> Run {
        if count == 0 {
            return Run::EMPTY;
        }
        let n = count as usize;
        let from = array_elements_ptr(source) as *const u64;
        let flags = array_object_flags_resolved(source);
        if flags & crate::gc::GC_ARRAY_RAW_F64_LAYOUT != 0 {
            copy_words(from, to, n);
            return Run::NUMBERS;
        }
        // The all-pointer claim tells the collector what to visit; the dense
        // prefix is the proof that no element is a hole.
        if flags & crate::gc::GC_LAYOUT_ALL_POINTERS != 0 && (*source).ek_prefix >= count {
            debug_assert!(crate::gc::layout_all_pointer_slots_would_hold(from, n));
            copy_words(from, to, n);
            return Run::POINTERS;
        }
        let mut run = Run::EMPTY;
        for i in 0..n {
            // GC_STORE_AUDIT(BARRIERED): `write_run` ends with the barrier.
            to.add(i)
                .write(run.note(element_or_undefined(*from.add(i))));
        }
        run
    }

    let write_values = |values: &[f64], to: *mut u64| {
        let mut run = Run::EMPTY;
        for (i, value) in values.iter().enumerate() {
            // GC_STORE_AUDIT(BARRIERED): remembered below, before anything can
            // allocate.
            to.add(i).write(run.note(value.to_bits()));
        }
        run
    };
    let middle = to.add(lead.len());
    let run = write_values(lead, to)
        .and(write_elements(source, middle, count))
        .and(write_values(trail, middle.add(count as usize)));
    settle_layout(run);
    if run.any_pointer && crate::gc::newborn_parent_needs_barrier(array as usize) {
        let words = lead.len() + count as usize + trail.len();
        crate::gc::runtime_write_barrier_newborn_slots(array as usize, to, words);
    }
}

/// [`append_dense_run`] for a `dest` without an element-shape proof, whose
/// overwritten words are logged.
unsafe fn write_dense_run(dest: *mut ArrayHeader, source: *const ArrayHeader, count: u32) {
    if count == 0 {
        return;
    }
    let start = (*dest).length;
    let to = array_elements_ptr(dest).add(start as usize) as *mut u64;
    write_run(dest, to, &[], source, count, &[], |run| {
        let flags = array_object_flags_resolved(dest);
        let settled = run.settle(flags, start);
        if settled != flags {
            let header = (dest as *mut u8).sub(crate::gc::GC_HEADER_SIZE);
            // GC_STORE_AUDIT(POINTER_FREE): scalar layout bits of the header.
            (*header.cast::<crate::gc::GcHeader>())._reserved = settled;
            crate::typed_feedback::invalidate_representation_change(dest as usize);
        }
    });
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
    // SAFETY: `source` is as `dense_literal_birth` wants it.
    unsafe { dense_literal_birth(&[], source, &[], extra) }
}

/// A fresh array holding `lead`, the elements of `source` and `trail`, with
/// room for `extra` more. Its layout is decided before its header is written.
///
/// # Safety
/// `source` is what [`dense_spread_source`] answered, with nothing allocated
/// since: a live, non-exotic head whose length is within its capacity.
#[inline]
pub(super) unsafe fn dense_literal_birth(
    lead: &[f64],
    source: *const ArrayHeader,
    trail: &[f64],
    extra: u32,
) -> *mut ArrayHeader {
    let values = (lead.len() + trail.len()) as u32;
    let length = (*source).length.saturating_add(values);
    let capacity = length.saturating_add(extra);
    let young = js_array_try_alloc_tag_scanned_unfilled(capacity);
    if !young.is_null() {
        fill_capacity_with_holes_from(young, length);
        fill_literal(young, lead, source, trail);
        return young;
    }
    // This birth can collect, so every operand is read back from a root.
    let scope = crate::gc::RuntimeHandleScope::new();
    let source = scope.root_raw_const_ptr(source);
    let lead = scope.root_nanbox_f64_slice(lead);
    let trail = scope.root_nanbox_f64_slice(trail);
    let (array, source) =
        source.across_const::<ArrayHeader, _>(|| js_array_alloc_tag_scanned(capacity));
    let read = |values: &[crate::gc::RuntimeHandle<'_>]| -> Vec<f64> {
        values.iter().map(|value| value.get_nanbox_f64()).collect()
    };
    fill_literal(array, &read(&lead), clean_arr_ptr(source), &read(&trail));
    array
}

/// Fill the fresh `array`, whose layout state is still zero, and publish it.
///
/// # Safety
/// `array` has the capacity, and nothing allocated since its birth.
#[inline(always)]
unsafe fn fill_literal(
    array: *mut ArrayHeader,
    lead: &[f64],
    source: *const ArrayHeader,
    trail: &[f64],
) {
    let count = (*source).length;
    let slots = array_elements_ptr(array) as *mut u64;
    write_run(array, slots, lead, source, count, trail, |run| {
        let born = crate::gc::GC_LAYOUT_POINTER_FREE | crate::gc::GC_ARRAY_RAW_F64_LAYOUT;
        super::alloc::install_birth_layout(array, run.settle(born, 0));
    });
    let length = count + (lead.len() + trail.len()) as u32;
    (*array).length = length;
    ek_birth_prefix(array, length);
}

/// The array a literal starts with: its first `lead` values, the elements of
/// `...source`, and the `values` left, with room for `extra` more. The caller
/// evaluated the values after the spread early, which nothing can tell.
fn spread_literal(values: &[f64], lead: usize, source: f64, extra: u32) -> *mut ArrayHeader {
    let (leading, trailing) = values.split_at(lead);
    if let Some(dense) = dense_spread_source(source) {
        // SAFETY: nothing allocated since the answer.
        return unsafe { dense_literal_birth(leading, dense, trailing, extra) };
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let source = scope.root_nanbox_f64(source);
    let values = scope.root_nanbox_f64_slice(values);
    let push = |array, value: &crate::gc::RuntimeHandle<'_>| {
        // SAFETY: `array` is this literal's current head.
        unsafe { js_array_literal_push(array, value.get_nanbox_f64()) }
    };
    // The leading values fit, so nothing collects before the iteration, which
    // roots the array itself.
    let array = js_array_alloc((values.len() as u32).saturating_add(extra));
    let array = values[..lead].iter().fold(array, push);
    let array = js_array_spread_append(array, source.get_nanbox_f64());
    values[lead..].iter().fold(array, push)
}

/// # Safety
/// `values` points at `lead + trail` readable values, or both are 0.
unsafe fn spread_literal_values<'v>(values: *const f64, lead: u32, trail: u32) -> &'v [f64] {
    match (lead + trail) as usize {
        0 => &[],
        n => std::slice::from_raw_parts(values, n),
    }
}

crate::cteval!(pure);
/// See [`spread_literal`].
///
/// # Safety
/// As [`spread_literal_values`].
// The iterator protocol can throw through the generated caller, so the test
// archives, which unwind, need the unwinding ABI (see `js_array_spread_append`).
#[cfg(panic = "abort")]
#[unsafe(no_mangle)]
pub unsafe extern "C" fn js_array_spread_literal(
    values: *const f64,
    lead: u32,
    trail: u32,
    source: f64,
    extra: u32,
) -> *mut ArrayHeader {
    let values = spread_literal_values(values, lead, trail);
    spread_literal(values, lead as usize, source, extra)
}

crate::cteval!(pure);
/// See [`spread_literal`].
///
/// # Safety
/// As [`spread_literal_values`].
#[cfg(not(panic = "abort"))]
#[unsafe(no_mangle)]
pub unsafe extern "C-unwind" fn js_array_spread_literal(
    values: *const f64,
    lead: u32,
    trail: u32,
    source: f64,
    extra: u32,
) -> *mut ArrayHeader {
    let values = spread_literal_values(values, lead, trail);
    spread_literal(values, lead as usize, source, extra)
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
