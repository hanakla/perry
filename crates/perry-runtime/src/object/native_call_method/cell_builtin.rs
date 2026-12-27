//! A method call on a cell whose kind answers methods by name.
//!
//! While the receiver has no own property of the name, and no prototype it
//! reads was changed, `Get(receiver, name)` is the builtin for every name. Such
//! a call runs the kind's own dispatcher; any other receiver takes the caller's
//! complete path.

use super::*;
use crate::object::builtin_method::{array_recv, map_ok, set_ok};

/// `object.name(args)` by the kind that one read of the header names. `None`
/// for an ordinary object, a function, and a cell whose own state or prototype
/// can answer; nothing has run then.
///
/// # Safety
/// `object` is any value; `args_ptr` names `args_len` values (or is null).
#[inline]
pub(super) unsafe fn call(
    object: f64,
    key: &class_holder::MethodKey<'_>,
    args_ptr: *const f64,
    args_len: usize,
) -> Option<f64> {
    let kind = crate::value::addr_class::pointer_value_header(object.to_bits())?.obj_type;
    match kind {
        crate::gc_array_type_pat!() | crate::gc::GC_TYPE_MAP | crate::gc::GC_TYPE_SET => {
            // An embedding host answers the properties of the cells it owns.
            #[cfg(feature = "native-host-objects")]
            if crate::gc::host_active() {
                return None;
            }
            match kind {
                crate::gc::GC_TYPE_MAP | crate::gc::GC_TYPE_SET => {
                    call_collection(object, kind, key, args_ptr, args_len)
                }
                _ => call_array(object, key, args_ptr, args_len),
            }
        }
        crate::gc::GC_TYPE_PROMISE | crate::gc::GC_TYPE_ERROR => {
            call_object_proto_name(object, key, args_ptr, args_len)
        }
        _ if crate::gc::is_byte_family_type(kind) => {
            call_byte_cell(object, key, args_ptr, args_len)
        }
        _ => None,
    }
}

/// A Buffer, a typed array or another byte cell.
#[inline]
unsafe fn call_byte_cell(
    object: f64,
    key: &class_holder::MethodKey<'_>,
    args_ptr: *const f64,
    args_len: usize,
) -> Option<f64> {
    use crate::object::{buffer_dispatch, typed_array_chain};
    if let Some(name) = key.text {
        if let Some(result) =
            buffer_dispatch::try_plain_buffer_method(object, name, args_ptr, args_len)
        {
            return Some(result);
        }
        if let Some(result) =
            typed_array_chain::try_declared_chain_call(object, name, args_ptr, args_len)
        {
            return Some(result);
        }
    }
    call_object_proto_name(object, key, args_ptr, args_len)
}

/// A Map or a Set. Nothing collects between the caller's argument buffer and
/// the callee: each arm hands its operands to a runtime entry that roots them
/// before it allocates, and `call_unknown_collection_method` roots all of them.
#[inline(never)]
unsafe fn call_collection(
    object: f64,
    kind: u8,
    key: &class_holder::MethodKey<'_>,
    args_ptr: *const f64,
    args_len: usize,
) -> Option<f64> {
    let plain = if kind == crate::gc::GC_TYPE_MAP {
        map_ok(object)
    } else {
        set_ok(object)
    };
    if !plain {
        return None;
    }
    if super::at_checkpoint(args_ptr, args_len, 6.0) { return Some(f64::from_bits(crate::value::TAG_UNDEFINED)); }
    let args = collection_methods::call_args(args_ptr, args_len);
    if let Some(result) = collection_methods::call_builtin(object, kind, key.text?, args) {
        return Some(result);
    }
    // A private or symbol member's internal alias is not a property key.
    if class_holder::name_is_not_a_prototype_method(key.bytes) {
        return None;
    }
    Some(
        crate::object::builtin_proto::call_unknown_collection_method(
            object,
            key.bytes,
            args,
            key.callee_text,
        ),
    )
}

/// An array. Its dispatcher reads the arguments across allocations, so they are
/// copied to cells that the collector rewrites, as the caller does for it.
#[inline(never)]
unsafe fn call_array(
    object: f64,
    key: &class_holder::MethodKey<'_>,
    args_ptr: *const f64,
    args_len: usize,
) -> Option<f64> {
    // `undefined` is no property key: an array with a named layout is refused.
    let array = array_recv(object, crate::value::TAG_UNDEFINED)?;
    let name = key.text?;
    let scope = crate::gc::RuntimeHandleScope::new();
    let receiver = scope.root_nanbox_f64(array);
    let cells = crate::object::arg_cells::ArgCells::copy(args_ptr, args_len);
    let args = scope.root_arg_cells(cells.cells()).handles();
    handle_methods::dispatch_handle(
        &scope,
        &receiver,
        &args,
        array,
        name,
        key,
        cells.as_ptr(),
        cells.len(),
    )
}
