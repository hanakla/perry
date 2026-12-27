//! Real Map/Set iterator objects (#2856).
//!
//! Node's `Map.prototype.{entries,keys,values}` and
//! `Set.prototype.{entries,keys,values}` return iterator OBJECTS — not
//! arrays. Each is `Array.isArray(...) === false`, exposes a `.next()`
//! method returning `{ value, done }`, is iterable via `Symbol.iterator`,
//! and is recognized by `util.types.isMapIterator()` / `isSetIterator()`.
//!
//! Representation mirrors `array/iter_object.rs`: a regular `ObjectHeader`
//! with a dedicated class id. Field 0 holds the backing Map/Set (NaN-boxed
//! pointer, so the object scanner keeps it alive), field 1 the cursor
//! index, field 2 the iterator kind. The collection is read LIVE at each
//! `.next()` through its raw cursor (`map_cursor_next_raw` /
//! `set_cursor_next_raw`), so insertion-order-after-delete (#2831) is honored.
//!
//! Dispatch lives in `object/native_call_method.rs` via the class-id check
//! next to the array iterator one; `flat_clone.rs` detects the class id so
//! `[...m.entries()]` / `Array.from(s.values())` drive `.next()`.

use crate::map::MapHeader;
use crate::object::map_set_subclass::CollectionBacking;
use crate::object::{js_object_alloc, js_object_set_field, ObjectHeader};
use crate::set::SetHeader;
use crate::value::{js_nanbox_get_pointer, js_nanbox_pointer, JSValue, TAG_UNDEFINED};

/// Class id reserved for Map iterators. Sits just past the array iterator
/// id (0xFFFF0006) in the 0xFFFF prefix reserved for runtime-defined
/// classes.
pub const MAP_ITERATOR_CLASS_ID: u32 = 0xFFFF_0007;
/// Class id reserved for Set iterators.
pub const SET_ITERATOR_CLASS_ID: u32 = 0xFFFF_0008;

/// Iterator kind tags — matches the i32 stored in field 2.
const KIND_KEYS: i32 = 1;
const KIND_VALUES: i32 = 0;
const KIND_ENTRIES: i32 = 2;

/// The iterator's reserved fields.
const BACKING: usize = 0;
const CURSOR: usize = 1;
const KIND: usize = 2;
const EPOCH: usize = 3;

/// Methods implemented intrinsically by the Map/Set iterator class-id
/// dispatcher. `return` and `throw` deliberately are not here: ordinary
/// collection iterators do not define them, and a user-installed own or
/// inherited method must flow through ordinary method lookup (#9098).
#[inline]
pub(crate) fn is_intrinsic_iterator_method(method_name: &str) -> bool {
    matches!(method_name, "next" | "Symbol.iterator" | "@@iterator")
}

/// `true` when `addr` carries a Map iterator object's class id.
pub fn is_map_iterator_addr(addr: usize) -> bool {
    iterator_class_id(addr) == Some(MAP_ITERATOR_CLASS_ID)
}

/// `true` when `addr` carries a Set iterator object's class id.
pub fn is_set_iterator_addr(addr: usize) -> bool {
    iterator_class_id(addr) == Some(SET_ITERATOR_CLASS_ID)
}

fn iterator_class_id(addr: usize) -> Option<u32> {
    // `util.types.isMapIterator(v)` / `isSetIterator(v)` hand any value's
    // candidate address here. The canonical header read rejects the handle
    // band and out-of-window bits before touching memory (#10479: the old
    // `addr < GC_HEADER_SIZE + 0x1000` floor let a proxy/fetch id through).
    unsafe {
        let header = crate::value::addr_class::try_read_gc_header(addr)?;
        if crate::gc_type_is_not_object!(header.obj_type) {
            return None;
        }
        Some((*(addr as *const ObjectHeader)).class_id)
    }
}

unsafe fn alloc_iterator(class_id: u32, coll_nanboxed: f64, kind: i32) -> f64 {
    let scope = crate::gc::RuntimeHandleScope::new();
    let coll_h = scope.root_nanbox_f64(coll_nanboxed);
    let obj_h = scope.root_raw_mut_ptr(js_object_alloc(class_id, 4));
    // Field 0: backing collection (NaN-boxed pointer so the GC scanner keeps it).
    obj_h.with_mut_ptr::<ObjectHeader, _>(|obj| {
        js_object_set_field(
            obj,
            0,
            JSValue::from_bits(coll_h.get_nanbox_f64().to_bits()),
        )
    });
    // Field 1: cursor index (index just past the last-returned entry), starts at 0.
    obj_h.with_mut_ptr::<ObjectHeader, _>(|obj| js_object_set_field(obj, 1, JSValue::number(0.0)));
    // Field 2: iterator kind.
    obj_h.with_mut_ptr::<ObjectHeader, _>(|obj| {
        js_object_set_field(obj, 2, JSValue::number(kind as f64))
    });
    // Field 3: the backing collection's compaction epoch this iterator last
    // synchronised with (starts at 0 — a cursor of 0 rebases to 0 through any
    // history). `next()` rebases the cursor through every squeeze recorded
    // since, so a compaction below the cursor can never skip an entry (#6075,
    // #6165 — and the multi-hole squeeze the key-based re-derive got wrong).
    obj_h.with_mut_ptr::<ObjectHeader, _>(|obj| js_object_set_field(obj, 3, JSValue::number(0.0)));
    // Link `[[Prototype]]` to the shared `%MapIteratorPrototype%` /
    // `%SetIteratorPrototype%` singleton so `Object.getPrototypeOf(it)` and the
    // inherited `.next` read resolve.
    obj_h.with_mut_ptr::<ObjectHeader, _>(|obj| {
        crate::object::attach_iterator_prototype(obj, class_id)
    });
    obj_h.with_mut_ptr::<ObjectHeader, _>(|obj| js_nanbox_pointer(obj as i64))
}

/// Build a fresh Map iterator object for `map` (raw pointer) of the given
/// kind. Returns the RAW iterator-object pointer as i64 (caller NaN-boxes).
unsafe fn map_iter_obj_raw(map: *const MapHeader, kind: i32) -> i64 {
    // #7570: these entries are reached from the DECLARED-type lowering of
    // `m.entries()`/`.keys()`/`.values()`, so `map` can be a `class X extends
    // Map` instance (a plain ObjectHeader) rather than a `MapHeader`. Every
    // `next()` would then read `keys_array` as the entries pointer (#8113 moved
    // the confusable word; the hazard is unchanged). Resolve onto the hidden backing before the iterator captures it.
    // Unlike the `js_map_*` entries this is not a `clean_map_ptr` caller — it
    // stores the raw pointer into the iterator object, so the redirect has to
    // happen here.
    let map = crate::map::resolve_map_receiver(map);
    if map.is_null() {
        return 0;
    }
    let nanboxed = alloc_iterator(MAP_ITERATOR_CLASS_ID, js_nanbox_pointer(map as i64), kind);
    js_nanbox_get_pointer(nanboxed)
}

unsafe fn set_iter_obj_raw(set: *const SetHeader, kind: i32) -> i64 {
    // #7570 — see `map_iter_obj_raw`.
    let set = crate::set::resolve_set_receiver(set);
    if set.is_null() {
        return 0;
    }
    let nanboxed = alloc_iterator(SET_ITERATOR_CLASS_ID, js_nanbox_pointer(set as i64), kind);
    js_nanbox_get_pointer(nanboxed)
}

// ---------------------------------------------------------------------------
// C-ABI entry points for codegen / runtime dispatch. Each takes a RAW
// Map/Set pointer (the handle from `unbox_to_i64`) and returns the RAW
// iterator-object pointer as i64; the caller NaN-boxes it.

#[unsafe(no_mangle)]
pub extern "C" fn js_map_entries_iter_obj(map: *const MapHeader) -> i64 {
    unsafe { map_iter_obj_raw(map, KIND_ENTRIES) }
}

#[unsafe(no_mangle)]
pub extern "C" fn js_map_keys_iter_obj(map: *const MapHeader) -> i64 {
    unsafe { map_iter_obj_raw(map, KIND_KEYS) }
}

#[unsafe(no_mangle)]
pub extern "C" fn js_map_values_iter_obj(map: *const MapHeader) -> i64 {
    unsafe { map_iter_obj_raw(map, KIND_VALUES) }
}

#[unsafe(no_mangle)]
pub extern "C" fn js_set_values_iter_obj(set: *const SetHeader) -> i64 {
    unsafe { set_iter_obj_raw(set, KIND_VALUES) }
}

#[unsafe(no_mangle)]
pub extern "C" fn js_set_keys_iter_obj(set: *const SetHeader) -> i64 {
    unsafe { set_iter_obj_raw(set, KIND_KEYS) }
}

#[unsafe(no_mangle)]
pub extern "C" fn js_set_entries_iter_obj(set: *const SetHeader) -> i64 {
    unsafe { set_iter_obj_raw(set, KIND_ENTRIES) }
}

// These are only invoked from generated LLVM IR (codegen emits the
// `.entries()`/`.keys()`/`.values()` call), so they have zero internal
// Rust callers. The whole-program auto-optimize bitcode link would
// otherwise internalize + dead-strip the `#[unsafe(no_mangle)]` exports and break
// the default compile path (see project_auto_optimize_keepalive).
#[cfg(feature = "keepalive-anchors")]
#[used(compiler)]
static KEEP_MAP_ENTRIES_ITER: extern "C" fn(*const MapHeader) -> i64 = js_map_entries_iter_obj;
#[cfg(feature = "keepalive-anchors")]
#[used(compiler)]
static KEEP_MAP_KEYS_ITER: extern "C" fn(*const MapHeader) -> i64 = js_map_keys_iter_obj;
#[cfg(feature = "keepalive-anchors")]
#[used(compiler)]
static KEEP_MAP_VALUES_ITER: extern "C" fn(*const MapHeader) -> i64 = js_map_values_iter_obj;
#[cfg(feature = "keepalive-anchors")]
#[used(compiler)]
static KEEP_SET_VALUES_ITER: extern "C" fn(*const SetHeader) -> i64 = js_set_values_iter_obj;
#[cfg(feature = "keepalive-anchors")]
#[used(compiler)]
static KEEP_SET_KEYS_ITER: extern "C" fn(*const SetHeader) -> i64 = js_set_keys_iter_obj;
#[cfg(feature = "keepalive-anchors")]
#[used(compiler)]
static KEEP_SET_ENTRIES_ITER: extern "C" fn(*const SetHeader) -> i64 = js_set_entries_iter_obj;

/// `[key, value]` pair array for Map entries / Set entries (`[v, v]`).
pub(crate) unsafe fn make_pair_array(key: f64, value: f64) -> f64 {
    let scope = crate::gc::RuntimeHandleScope::new();
    let key = scope.root_nanbox_f64(key);
    let value = scope.root_nanbox_f64(value);
    #[cfg(perry_gc_instruments)]
    if crate::loop_paths::IN_STEP.load(std::sync::atomic::Ordering::Relaxed) {
        crate::gc::gc_collect_minor();
    }
    let pair = crate::array::js_array_alloc_literal(2);
    let values = [key.get_nanbox_f64(), value.get_nanbox_f64()];
    crate::array::fill_newborn_array(pair, values.as_ptr(), 2);
    js_nanbox_pointer(pair as i64)
}

/// Dispatch `.next()` / `[Symbol.iterator]()` on a Map or Set iterator object.
/// A `next` the program put on it or on its prototype is called.
pub unsafe fn dispatch_collection_iterator_method(
    iter: *mut ObjectHeader,
    method_name: &str,
) -> f64 {
    if method_name != "next" {
        return if is_intrinsic_iterator_method(method_name) {
            js_nanbox_pointer(iter as i64)
        } else {
            f64::from_bits(TAG_UNDEFINED)
        };
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let iter_h = scope.root_nanbox_f64(js_nanbox_pointer(iter as i64));
    if let Some(result) = crate::object::call_overridden_iterator_next(iter, (*iter).class_id) {
        return result;
    }
    collection_iterator_next(js_nanbox_get_pointer(iter_h.get_nanbox_f64()) as *mut ObjectHeader)
}

/// `%MapIteratorPrototype%.next` / `%SetIteratorPrototype%.next` on a branded
/// `iter` (#9019). It ignores an own patched `next`, which may delegate to
/// this function and would re-enter itself forever.
pub(crate) unsafe fn collection_iterator_next(iter: *mut ObjectHeader) -> f64 {
    let value = advance_collection_iterator(iter);
    crate::iter_result::make_iter_result(value.unwrap_or(JSValue::undefined()), value.is_none())
}

/// An entry of a Map or a Set, and where a walk goes on after it. `cursor`
/// counts from the compaction `epoch`. The key of a Set entry is its value.
pub(crate) struct CollectionEntry {
    pub key: f64,
    pub value: f64,
    pub cursor: u32,
    pub epoch: u32,
}

/// The first live entry at or after `cursor`, which counts from `epoch`. The
/// cursor is rebased through every squeeze since then. Allocates nothing.
pub(crate) unsafe fn next_collection_entry(
    collection: CollectionBacking,
    cursor: u32,
    epoch: u32,
) -> Option<CollectionEntry> {
    let (at, key, value, epoch) = match collection {
        CollectionBacking::Map(map) => {
            let at = crate::map::map_cursor_next_raw(map, cursor, epoch)?;
            let key = crate::map::map_entry_key_raw(map, at);
            let value = crate::map::map_entry_value_raw(map, at);
            (at, key, value, crate::map::map_compaction_epoch(map))
        }
        CollectionBacking::Set(set) => {
            let at = crate::set::set_cursor_next_raw(set, cursor, epoch)?;
            let value = crate::set::set_value_raw(set, at);
            (at, value, value, crate::set::set_compaction_epoch(set))
        }
    };
    Some(CollectionEntry {
        key,
        value,
        cursor: at + 1,
        epoch,
    })
}

/// One step of a branded Map or Set iterator: its next value, or `None` when
/// it is exhausted. Only the pair of an `entries()` iterator allocates, after
/// the last use of `iter`.
pub(crate) unsafe fn advance_collection_iterator(iter: *mut ObjectHeader) -> Option<JSValue> {
    let slots = crate::meta_slots_of!(crate::meta_obj_runtime_born!(iter));
    let number = |slot: usize| f64::from_bits(*slots.add(slot));
    let backing = JSValue::from_bits(*slots.add(BACKING));
    if !backing.is_pointer() {
        return None;
    }
    let collection = if (*iter).class_id == MAP_ITERATOR_CLASS_ID {
        CollectionBacking::Map(backing.as_pointer::<MapHeader>().cast_mut())
    } else {
        CollectionBacking::Set(backing.as_pointer::<SetHeader>().cast_mut())
    };
    let (cursor, epoch) = (number(CURSOR) as u32, number(EPOCH) as u32);
    let Some(entry) = next_collection_entry(collection, cursor, epoch) else {
        // An exhausted iterator stays exhausted when entries are appended.
        js_object_set_field(iter, BACKING as u32, JSValue::undefined());
        return None;
    };
    // GC_STORE_AUDIT(POINTER_FREE): these reserved slots only hold numbers.
    slots.add(CURSOR).write(f64::from(entry.cursor).to_bits());
    slots.add(EPOCH).write(f64::from(entry.epoch).to_bits());
    let value = match number(KIND) as i32 {
        KIND_KEYS => entry.key,
        KIND_VALUES => entry.value,
        _ => make_pair_array(entry.key, entry.value),
    };
    Some(JSValue::from_bits(value.to_bits()))
}

/// Public result-object protocol; only native compiled steps may elide it.
#[unsafe(no_mangle)]
pub unsafe extern "C-unwind" fn js_for_of_next(iter: f64) -> f64 {
    let result = crate::object::js_native_call_method(
        iter,
        b"next".as_ptr() as *const i8,
        4,
        std::ptr::null(),
        0,
    );
    crate::symbol::js_iterator_result_validate(result)
}

#[cfg(feature = "keepalive-anchors")]
#[used(compiler)]
static KEEP_JS_FOR_OF_NEXT: unsafe extern "C-unwind" fn(f64) -> f64 = js_for_of_next;
