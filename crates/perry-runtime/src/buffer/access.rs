use super::*;

/// Read the byte at `index`, resolving a registered view to its ultimate
/// backing buffer. Returns `None` for a null receiver or an out-of-range
/// index (`index < 0` or `index >= length`). Shared by the native i32
/// accessor (`js_buffer_get`) and the JS-value accessor
/// (`js_buffer_index_get_value`) so their read semantics never drift.
#[inline]
unsafe fn read_buffer_byte(buf_ptr: *const BufferHeader, index: i32) -> Option<u8> {
    if buf_ptr.is_null() || index < 0 || index as usize >= super::store::length(buf_ptr as usize) {
        return None;
    }
    let data = byte_access_data(buf_ptr);
    if super::is_shared_array_buffer(super::store::owner(buf_ptr as usize)) {
        // A pointer-backed view may alias a SAB on another agent. Relaxed
        // atomic bytes preserve ordinary shared-memory reads without allowing
        // the optimizer to treat their contents as loop-invariant.
        return Some(
            (*(data.add(index as usize) as *const std::sync::atomic::AtomicU8))
                .load(std::sync::atomic::Ordering::Relaxed),
        );
    }
    Some(*data.add(index as usize))
}

/// Resolve the current owner store immediately before a leaf element access.
#[inline]
pub(crate) unsafe fn byte_access_data(buf_ptr: *const BufferHeader) -> *mut u8 {
    super::store::data(buf_ptr as usize)
}

#[inline(always)]
pub(crate) fn admitted_u8_read(addr: usize, index: i32) -> Option<u8> {
    let obj_type = super::header::byte_cell_type(addr)?;
    if !matches!(
        obj_type & !0x20,
        crate::gc::GC_TYPE_BUFFER | crate::gc::GC_TYPE_BUFFER_UINT8ARRAY
    ) {
        return None;
    }
    unsafe { read_buffer_byte(addr as *const BufferHeader, index) }
}

/// Could `addr` be a cell `admitted_u8_read` / `admitted_u8_write` serve (a
/// Node `Buffer` owner or view)? One header load and one compare, so a
/// dispatcher can keep every other receiver off the out-of-line byte arm. A
/// filter only: the arm itself proves the cell before reading it.
#[inline(always)]
pub(crate) fn is_admitted_u8_cell(addr: usize) -> bool {
    unsafe { crate::value::addr_class::try_read_gc_header(addr) }
        .is_some_and(|header| header.obj_type & !0x20 == crate::gc::GC_TYPE_BUFFER)
}

#[inline(always)]
pub(crate) fn admitted_u8_write(addr: usize, index: i32, byte: u8) -> bool {
    let Some(obj_type) = super::header::byte_cell_type(addr) else {
        return false;
    };
    if !matches!(
        obj_type & !0x20,
        crate::gc::GC_TYPE_BUFFER | crate::gc::GC_TYPE_BUFFER_UINT8ARRAY
    ) {
        return false;
    }
    if index < 0 || index as usize >= unsafe { super::store::length(addr) } {
        return false;
    }
    js_buffer_set(addr as *mut BufferHeader, index, byte as i32);
    true
}

/// Get a byte at the specified index. Native i32 accessor: an out-of-range
/// index yields the `0` sentinel because every caller here has proven the
/// index in bounds or consumes the byte in a native integer context. A
/// JS-value `buf[i]` read must instead yield `undefined` for out-of-range —
/// use `js_buffer_index_get_value` for that (#6088).
#[unsafe(no_mangle)]
pub extern "C" fn js_buffer_get(buf_ptr: *const BufferHeader, index: i32) -> i32 {
    unsafe { read_buffer_byte(buf_ptr, index).map_or(0, |byte| byte as i32) }
}

/// `buf[i]` / `uint8array[i]` read as a JS value. Perry's `Uint8Array` is
/// Buffer-backed, so both share this accessor. An out-of-range canonical
/// integer index reads `undefined` — the ECMAScript IntegerIndexedExotic
/// `[[Get]]` semantics — NOT the `0` byte-sentinel of the native
/// `js_buffer_get` (#6088). Negative and fractional keys never reach here
/// (codegen routes them to the dynamic-key helper); an in-range read returns
/// the byte as a plain (non-NaN) f64, which is its own NaN-boxed JS number.
#[unsafe(no_mangle)]
pub extern "C" fn js_buffer_index_get_value(buf_ptr: *const BufferHeader, index: i32) -> f64 {
    match unsafe { read_buffer_byte(buf_ptr, index) } {
        Some(byte) => byte as f64,
        None => f64::from_bits(crate::value::TAG_UNDEFINED),
    }
}

// #6088: force-keep the JS-value buffer index getter under LTO /
// auto-optimize. It has zero internal Rust callers — codegen emits the only
// call (in `perry-codegen/src/expr/index_get.rs`), so a whole-program bitcode
// link is otherwise free to internalize and dead-strip it. The `#[used]`
// anchor pins it (mirrors `KEEP_JS_TYPED_ARRAY_INDEX_GET_DYNAMIC`).
#[cfg(feature = "keepalive-anchors")]
#[used(compiler)]
static KEEP_JS_BUFFER_INDEX_GET_VALUE: extern "C" fn(*const BufferHeader, i32) -> f64 =
    js_buffer_index_get_value;

/// Set a byte at the specified index
#[unsafe(no_mangle)]
pub extern "C" fn js_buffer_set(buf_ptr: *mut BufferHeader, index: i32, value: i32) {
    if buf_ptr.is_null() || index < 0 {
        return;
    }
    unsafe { store_byte(buf_ptr, index as usize, (value & 0xFF) as u8) }
}

/// Store `byte` at `index`; an index outside the view stores nothing.
unsafe fn store_byte(buf_ptr: *mut BufferHeader, index: usize, byte: u8) {
    unsafe {
        if index >= super::store::length(buf_ptr as usize) {
            return;
        }
        let data = byte_access_data(buf_ptr);
        if super::is_shared_array_buffer(super::store::owner(buf_ptr as usize)) {
            (*(data.add(index) as *const std::sync::atomic::AtomicU8))
                .store(byte, std::sync::atomic::Ordering::Relaxed);
            return;
        }
        *data.add(index) = byte;
    }
}

/// `buf[index] = value` for a `Buffer` / `Uint8Array` with a JS value: the
/// element store of an integer-indexed object (TypedArraySetElement).
/// `ToNumber(value)` first, for every index (an invalid one included): an
/// object's `valueOf` / `toString` / `Symbol.toPrimitive` runs, a BigInt or a
/// Symbol throws a TypeError and nothing is stored. Then `ToUint8` (modulo
/// 2^8, not a saturating cast) and the store, if `index` is still inside the
/// view: the conversion may have detached, shrunk or moved it, so the bound
/// is the one `js_buffer_set` reads after it.
///
/// Every runtime byte store that receives a JS value goes through here; the
/// raw `js_buffer_set` takes an already-converted integer.
pub(crate) fn js_buffer_set_value(buf_ptr: *mut BufferHeader, index: i32, value: f64) {
    if buf_ptr.is_null() {
        return;
    }
    let v = crate::value::JSValue::from_bits(value.to_bits());
    if v.is_number() {
        let byte = crate::typedarray_hook_slots::jsvalue_to_uint8(value);
        js_buffer_set(buf_ptr, index, i32::from(byte));
        return;
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let buf = scope.root_raw_mut_ptr(buf_ptr);
    let byte = crate::typedarray_hook_slots::jsvalue_to_uint8(value);
    buf.with_mut_ptr::<BufferHeader, _>(|buf_ptr| js_buffer_set(buf_ptr, index, i32::from(byte)));
}

/// Copy bytes from source buffer into target buffer at given offset.
/// Implements Uint8Array.prototype.set(source, offset)
#[unsafe(no_mangle)]
pub extern "C" fn js_buffer_set_from(
    target: *mut BufferHeader,
    source: *const BufferHeader,
    offset: i32,
) {
    let source = crate::value::addr_class::receiver_addr(source as u64);
    if source == 0 {
        return;
    }
    let source_value = f64::from_bits(crate::value::JSValue::pointer(source as *const u8).bits());
    js_buffer_set_from_value(target, source_value, offset as f64);
}

/// `%TypedArray%.prototype.set` of a Buffer/Uint8Array receiver.
#[unsafe(no_mangle)]
pub extern "C" fn js_buffer_set_from_value(
    target: *mut BufferHeader,
    source_value: f64,
    offset_value: f64,
) -> f64 {
    match super::from::buffer_receiver(target) {
        Some(target) => crate::typedarray_hook_slots::js_typed_array_set_from(
            target.cast(),
            source_value,
            offset_value,
        ),
        None => f64::from_bits(crate::value::TAG_UNDEFINED),
    }
}

/// The index is relative to the original length. The indexed read observes
/// any detach or resize performed by the operand's valueOf.
pub(crate) unsafe fn buffer_at(addr: usize, index: f64) -> f64 {
    let len = super::store::validated_length(addr) as i64;
    let (index, buf) = crate::array::index_operand_across(addr as *const ArrayHeader, index);
    let mut idx = index as i64;
    if idx < 0 {
        idx += len;
    }
    if idx < 0 || idx >= len {
        return f64::from_bits(crate::value::TAG_UNDEFINED);
    }
    js_buffer_index_get_value(buf.cast(), idx as i32)
}

/// Create a shared Buffer slice / Uint8Array subarray in constant space.
#[unsafe(no_mangle)]
pub extern "C" fn js_buffer_slice(
    buf_ptr: *const BufferHeader,
    start: i32,
    end: i32,
) -> *mut BufferHeader {
    if buf_ptr.is_null() {
        return buffer_alloc(0);
    }
    let len = unsafe { super::store::subarray_length(buf_ptr as usize) };
    let (start, length) = slice_bounds(len as i64, start, end);
    let brand = if is_uint8array_buffer(buf_ptr as usize) {
        crate::gc::GC_TYPE_BUFFER_UINT8ARRAY
    } else {
        crate::gc::GC_TYPE_BUFFER
    };
    let result = super::store::new_view(brand, buf_ptr as usize, start, length, false);
    result
}

fn slice_bounds(len: i64, start: i32, end: i32) -> (u32, u32) {
    let bound = |index: i32| {
        if index < 0 {
            (len + index as i64).max(0)
        } else {
            (index as i64).min(len)
        }
    };
    let start = bound(start);
    (start as u32, (bound(end) - start).max(0) as u32)
}

/// ArrayBuffer/SharedArrayBuffer and Uint8Array `.slice()` copy their bytes.
/// Buffer `.slice()` alone has the shared semantics of `.subarray()`.
pub(crate) fn buffer_slice_copy(
    buf: *const BufferHeader,
    start: i32,
    end: i32,
) -> *mut BufferHeader {
    let len = unsafe { super::store::validated_length(buf as usize) };
    let (start, length) = slice_bounds(len as i64, start, end);
    copy_byte_range(buf, start, length)
}

/// The receiver length is captured before index conversion and species lookup.
/// A length-tracking view can shrink before we borrow its bytes.
pub(crate) fn copy_byte_range(
    buf: *const BufferHeader,
    start: u32,
    length: u32,
) -> *mut BufferHeader {
    let scope = crate::gc::RuntimeHandleScope::new();
    let source = scope.root_raw_const_ptr(buf);
    let brand = if is_array_buffer(buf as usize) {
        crate::gc::GC_TYPE_BUFFER_ARRAY_BUFFER
    } else if is_shared_array_buffer(buf as usize) {
        crate::gc::GC_TYPE_BUFFER_SHARED_ARRAY_BUFFER
    } else if is_uint8array_buffer(buf as usize) {
        crate::gc::GC_TYPE_BUFFER_UINT8ARRAY
    } else {
        crate::gc::GC_TYPE_BUFFER
    };
    let result = super::store::store_alloc(brand, length, super::store::Init::Uninit);
    unsafe {
        super::store::set_length(result as usize, length);
        super::bytes::no_gc(|scope| {
            let src = super::bytes::bytes(
                source.with_const_ptr::<BufferHeader, _>(|source_ptr| {
                    crate::value::js_nanbox_pointer(source_ptr as i64)
                }),
                scope,
            )?;
            let dst =
                super::bytes::bytes_mut(crate::value::js_nanbox_pointer(result as i64), scope)?;
            let src = src.get(start as usize..).unwrap_or_default();
            let count = src.len().min(dst.len());
            dst[..count].copy_from_slice(&src[..count]);
            dst[count..].fill(0);
            Ok::<_, super::bytes::NotBytes>(())
        })
        .unwrap_or_else(|_| super::store::invalid_view());
    }
    result
}
