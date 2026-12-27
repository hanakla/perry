//! The conversions of `s = s + a + b` whose order no generated code can observe.

use super::*;
use crate::value::{
    is_reference_bits, js_add_throw_if_symbol, js_nanbox_string, js_to_primitive_default_for_add,
    JSValue,
};

/// An object or a Symbol.
#[inline]
fn needs_conversion(value: f64) -> bool {
    is_reference_bits(value.to_bits())
}

/// The heap string in `value`.
fn heap_string(value: f64) -> Option<*const StringHeader> {
    let value = JSValue::from_bits(value.to_bits());
    let string = value.is_string().then(|| value.as_string_ptr())?;
    is_valid_string_ptr(string).then_some(string)
}

/// Join `parts` after converting each operand of `s = s + a + b` in order:
/// ToPrimitive with the default hint, and a throw for a Symbol. `parts[0]` is
/// `s`. `None` when no operand needs a conversion.
///
/// A conversion runs user code. It can collect, and it can append to `s`, which
/// grows that string in place: the result starts with the text from before.
pub(super) fn append_converted<const MAX_PARTS: usize>(
    parts: *const f64,
    n: usize,
) -> Option<*mut StringHeader> {
    let parts = unsafe { slice::from_raw_parts(parts, n) };
    if !parts[1..].iter().any(|part| needs_conversion(*part)) {
        return None;
    }
    let scope = crate::gc::RuntimeHandleScope::new();
    let mut handles = [None; MAX_PARTS];
    for (handle, part) in handles.iter_mut().zip(parts) {
        *handle = Some(scope.root_nanbox_f64(*part));
    }
    let head = handles[0]?;
    let length = heap_string(head.get_nanbox_f64()).map(|s| unsafe { (*s).utf16_len });

    for operand in handles[1..n].iter().flatten() {
        if needs_conversion(operand.get_nanbox_f64()) {
            unsafe {
                let primitive = js_to_primitive_default_for_add(operand.get_nanbox_f64());
                js_add_throw_if_symbol(primitive);
                operand.set_nanbox_f64(primitive);
            }
        }
    }

    if let (Some(length), Some(s)) = (length, heap_string(head.get_nanbox_f64())) {
        if unsafe { (*s).utf16_len } != length {
            let before = js_string_slice(s, 0, length as i32);
            head.set_nanbox_f64(js_nanbox_string(before as i64));
        }
    }
    let mut converted = [0.0; MAX_PARTS];
    for (value, handle) in converted.iter_mut().zip(handles.iter().flatten()) {
        *value = handle.get_nanbox_f64();
    }
    Some(js_string_concat_chain(converted.as_ptr(), n as i32))
}
