//! Shared synchronous IteratorClose and yield* abrupt protocol operations.
use super::{is_object_like_value, throw_iterator_result_not_object};

/// GetMethod(iter, name): `None` when the property is nullish.
fn protocol_method(iter: &crate::gc::RuntimeHandle<'_>, name: &'static [u8]) -> Option<f64> {
    let key = crate::string::static_key_atom(name);
    let method = crate::object::js_object_get_field_by_name_f64(
        crate::value::js_nanbox_get_pointer(iter.get_nanbox_f64())
            as *const crate::object::ObjectHeader,
        key,
    );
    if matches!(
        method.to_bits(),
        crate::value::TAG_UNDEFINED | crate::value::TAG_NULL
    ) {
        return None;
    }
    if !crate::proxy::is_callable_function(method) {
        crate::closure::throw_not_callable();
    }
    Some(method)
}

/// Call(method, iter, « arg »), whose result must be an Object.
fn call_protocol_method(
    iter: &crate::gc::RuntimeHandle<'_>,
    method: f64,
    arg: Option<&crate::gc::RuntimeHandle<'_>>,
) -> f64 {
    let args = [arg.map_or(0.0, |arg| arg.get_nanbox_f64())];
    let result = unsafe {
        crate::closure::native_call_value_this(
            method,
            crate::closure::JsThis::from_f64(iter.get_nanbox_f64()),
            if arg.is_some() {
                args.as_ptr()
            } else {
                std::ptr::null()
            },
            usize::from(arg.is_some()),
        )
    };
    if !is_object_like_value(result) {
        throw_iterator_result_not_object();
    }
    result
}

#[inline(never)]
fn call_protocol(iter: f64, arg: f64, name: &'static [u8]) -> Option<f64> {
    let scope = crate::gc::RuntimeHandleScope::new();
    let iter = scope.root_nanbox_f64(iter);
    let arg = scope.root_nanbox_f64(arg);
    let method = protocol_method(&iter, name)?;
    Some(call_protocol_method(&iter, method, Some(&arg)))
}

/// The `return` that a sync generator inherits, when nothing before
/// `%GeneratorPrototype%` on its chain has a property.
unsafe fn generator_inherited_return(iter: f64) -> Option<f64> {
    let header = crate::value::addr_class::pointer_value_header(iter.to_bits())?;
    if crate::gc_type_is_not_object!(header.obj_type) {
        return None;
    }
    let iter = crate::value::js_nanbox_get_pointer(iter) as *const crate::object::ObjectHeader;
    let holder = crate::object::sync_generator_next_owner(iter)?;
    crate::runtime_state_key!(b"return").read_own(holder.cast_mut())
}

/// IteratorClose of an iterator that is not done (ECMA-262 7.4.11). It drops
/// the result of `return`, so a sync generator whose `return` is the intrinsic
/// one is resumed directly: its `finally` blocks run, and no IteratorResult is
/// made of what they yield or return.
#[inline(never)]
fn close_iterator(iter: f64) {
    let scope = crate::gc::RuntimeHandleScope::new();
    let iter = scope.root_nanbox_f64(iter);
    let method = unsafe { generator_inherited_return(iter.get_nanbox_f64()) }
        .or_else(|| protocol_method(&iter, b"return"));
    let Some(method) = method else {
        return;
    };
    let undefined = f64::from_bits(crate::value::TAG_UNDEFINED);
    let resumed = unsafe {
        crate::object::resume_intrinsic_sync_step(iter.get_nanbox_f64(), method, undefined)
    };
    if resumed.is_none() {
        call_protocol_method(&iter, method, None);
    }
}

fn iterator_close_if_not_done(iter: f64, done: f64) -> f64 {
    if crate::value::js_is_truthy(done) == 0
        && !unsafe { crate::object::collection_iterator_has_no_return(iter) }
    {
        close_iterator(iter);
    }
    f64::from_bits(crate::value::TAG_UNDEFINED)
}

#[cold]
fn iterator_close_on_throw(iter: f64, done: f64, error: f64) -> f64 {
    // Original throw completion wins over GetMethod/Call/result failures.
    // Both pending operands survive nested user code and catch restoration.
    let scope = crate::gc::RuntimeHandleScope::new();
    let iter = scope.root_nanbox_f64(iter);
    let error = scope.root_nanbox_f64(error);
    if crate::value::js_is_truthy(done) == 0 {
        let _ = crate::exception::catch_js_throw(|| {
            iterator_close_if_not_done(iter.get_nanbox_f64(), done);
        });
    }
    error.get_nanbox_f64()
}

/// `yield*`'s pull: Call(captured `[[NextMethod]]`, iterator, « received »).
/// A sync generator delegate stepped through its intrinsic `next` is its
/// record's resume: the step value comes back raw, and its kind stays in the
/// delegate's record for [`iterator_delegate_kind`]. Any other pull returns
/// its result object, after the spec's "innerResult is not an Object" check;
/// the outer generator re-yields it unchanged when it is not done.
fn iterator_delegate_step(iter: f64, next: f64, value: f64) -> f64 {
    if let Some(step) = unsafe { crate::object::resume_intrinsic_sync_step(iter, next, value) } {
        return step.value;
    }
    if !crate::proxy::is_callable_function(next) {
        crate::closure::throw_not_callable();
    }
    let args = [value];
    let result = unsafe {
        crate::closure::native_call_value_this(
            next,
            crate::closure::JsThis::from_f64(iter),
            args.as_ptr(),
            1,
        )
    };
    if !is_object_like_value(result) {
        throw_iterator_result_not_object();
    }
    result
}

/// What the preceding [`iterator_delegate_step`] through the same captured
/// (`iter`, `next`) returned: 0 a yielded value, 1 the completion value, or 2
/// an inner result object. The same per-use proof selects the record's own
/// step control; nothing is remembered between the two operations.
fn iterator_delegate_kind(iter: f64, next: f64) -> f64 {
    crate::object::intrinsic_sync_step_kind(iter, next).unwrap_or(crate::object::STEP_INNER_RESULT)
        as f64
}

#[cold]
fn iterator_delegate_return(iter: f64, value: f64) -> f64 {
    // Undefined is an absence sentinel; a present method returning undefined
    // instead throws in call_protocol. Unfinished results retain identity.
    call_protocol(iter, value, b"return")
        .unwrap_or_else(|| f64::from_bits(crate::value::TAG_UNDEFINED))
}

#[cold]
fn iterator_delegate_throw(iter: f64, error: f64) -> f64 {
    let scope = crate::gc::RuntimeHandleScope::new();
    let iter = scope.root_nanbox_f64(iter);
    let error = scope.root_nanbox_f64(error);
    if let Some(result) = call_protocol(iter.get_nanbox_f64(), error.get_nanbox_f64(), b"throw") {
        return result;
    }
    iterator_close_if_not_done(
        iter.get_nanbox_f64(),
        f64::from_bits(crate::value::TAG_FALSE),
    );
    let msg = b"The iterator does not provide a 'throw' method";
    let msg = crate::string::js_string_from_bytes(msg.as_ptr(), msg.len() as u32);
    crate::exception::throw_core(crate::error::CoreError::type_error(msg))
}

#[cfg(panic = "abort")]
#[inline(never)]
#[unsafe(no_mangle)]
pub extern "C" fn js_iterator_close_if_not_done(iter: f64, done: f64) -> f64 {
    iterator_close_if_not_done(iter, done)
}

#[cfg(not(panic = "abort"))]
#[inline(never)]
#[unsafe(no_mangle)]
pub extern "C-unwind" fn js_iterator_close_if_not_done(iter: f64, done: f64) -> f64 {
    iterator_close_if_not_done(iter, done)
}

#[cfg(panic = "abort")]
#[inline(never)]
#[unsafe(no_mangle)]
pub extern "C" fn js_iterator_close_on_throw(iter: f64, done: f64, error: f64) -> f64 {
    iterator_close_on_throw(iter, done, error)
}

#[cfg(not(panic = "abort"))]
#[inline(never)]
#[unsafe(no_mangle)]
pub extern "C-unwind" fn js_iterator_close_on_throw(iter: f64, done: f64, error: f64) -> f64 {
    iterator_close_on_throw(iter, done, error)
}

#[cfg(panic = "abort")]
#[unsafe(no_mangle)]
pub extern "C" fn js_iterator_delegate_step(iter: f64, next: f64, value: f64) -> f64 {
    iterator_delegate_step(iter, next, value)
}

#[cfg(not(panic = "abort"))]
#[unsafe(no_mangle)]
pub extern "C-unwind" fn js_iterator_delegate_step(iter: f64, next: f64, value: f64) -> f64 {
    iterator_delegate_step(iter, next, value)
}

/// Reads one record control; never throws or collects.
#[unsafe(no_mangle)]
pub extern "C" fn js_iterator_delegate_kind(iter: f64, next: f64) -> f64 {
    iterator_delegate_kind(iter, next)
}

#[cfg(panic = "abort")]
#[unsafe(no_mangle)]
pub extern "C" fn js_iterator_delegate_return(iter: f64, value: f64) -> f64 {
    iterator_delegate_return(iter, value)
}

#[cfg(not(panic = "abort"))]
#[unsafe(no_mangle)]
pub extern "C-unwind" fn js_iterator_delegate_return(iter: f64, value: f64) -> f64 {
    iterator_delegate_return(iter, value)
}

#[cfg(panic = "abort")]
#[unsafe(no_mangle)]
pub extern "C" fn js_iterator_delegate_throw(iter: f64, error: f64) -> f64 {
    iterator_delegate_throw(iter, error)
}

#[cfg(not(panic = "abort"))]
#[unsafe(no_mangle)]
pub extern "C-unwind" fn js_iterator_delegate_throw(iter: f64, error: f64) -> f64 {
    iterator_delegate_throw(iter, error)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{closure, object, string, value};
    use std::sync::atomic::{AtomicUsize, Ordering};
    per_test_global! {
        static CALLS: AtomicUsize = AtomicUsize::new(0);
    }
    extern "C" fn returns_object(
        _closure: *const closure::ClosureHeader,
        _this: closure::JsThis,
        value: f64,
    ) -> f64 {
        CALLS.fetch_add(1, Ordering::Relaxed);
        let obj = object::js_object_alloc(0, 1);
        let key = string::js_string_from_bytes(b"value".as_ptr(), 5);
        object::js_object_set_field_by_name(obj, key, value);
        value::js_nanbox_pointer(obj as i64)
    }
    fn iterator(method: f64) -> f64 {
        let obj = object::js_object_alloc(0, 1);
        let key = string::js_string_from_bytes(b"return".as_ptr(), 6);
        object::js_object_set_field_by_name(obj, key, method);
        value::js_nanbox_pointer(obj as i64)
    }
    #[test]
    fn iterator_close_calls_only_before_exhaustion() {
        CALLS.store(0, Ordering::Relaxed);
        let method = closure::js_closure_alloc(crate::fn_info!(returns_object, 1), 0);
        let iter = iterator(value::js_nanbox_pointer(method as i64));
        iterator_close_if_not_done(iter, f64::from_bits(value::TAG_TRUE));
        assert_eq!(CALLS.load(Ordering::Relaxed), 0);
        iterator_close_if_not_done(iter, f64::from_bits(value::TAG_FALSE));
        assert_eq!(CALLS.load(Ordering::Relaxed), 1);
        let result = iterator_delegate_return(iter, 42.0);
        let key = string::js_string_from_bytes(b"value".as_ptr(), 5);
        let got = object::js_object_get_field_by_name_f64(
            value::js_nanbox_get_pointer(result) as *const object::ObjectHeader,
            key,
        );
        assert_eq!(got, 42.0);
        assert_eq!(CALLS.load(Ordering::Relaxed), 2);
    }
    #[test]
    fn iterator_close_preserves_throw_and_checks_callability() {
        let iter = iterator(17.0);
        assert!(crate::exception::catch_js_throw(|| {
            iterator_close_if_not_done(iter, f64::from_bits(value::TAG_FALSE));
        })
        .is_err());
        assert_eq!(
            iterator_close_on_throw(iter, f64::from_bits(value::TAG_FALSE), 91.0),
            91.0
        );
        let absent = iterator(f64::from_bits(value::TAG_UNDEFINED));
        assert_eq!(
            iterator_delegate_return(absent, 1.0).to_bits(),
            value::TAG_UNDEFINED
        );
        assert!(crate::exception::catch_js_throw(|| {
            iterator_delegate_throw(absent, 1.0);
        })
        .is_err());
    }
}
