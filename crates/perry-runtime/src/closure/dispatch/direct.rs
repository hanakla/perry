//! The resolvers compiled code asks, once before a loop, for a callback body
//! it may call directly (`js_closure_resolve_plain_direct_call`,
//! `js_closure_resolve_versioned_loop_direct_call`).
//!
//! The answer is invariant for a fixed closure. `closure->info` is written
//! once by `js_closure_alloc`; collection can move the ClosureHeader, but its
//! info still names the same static code address. A site that can retarget
//! its callee must resolve again.

use super::*;

/// Resolve a closure for a fixed call arity: `Some` when every call at
/// `arity` can jump straight to the compiled body (no bound-method routing,
/// no rest bundling, no undefined-padding).
#[inline]
pub(crate) fn resolve_direct_info(
    closure: *const ClosureHeader,
    arity: u32,
) -> Option<&'static crate::closure::JsFunctionInfo> {
    let info = crate::closure::closure_info(closure)?;
    match resolve_strategy(info).kind() {
        DispatchKind::Arity(declared) if !super::arity_needs_dispatch(declared, arity) => {
            Some(info)
        }
        _ => None,
    }
}

/// Resolve one callback for PLAIN calls (`f(x)`) at a method boundary: the
/// body the caller may call directly, passing `undefined` as its receiver —
/// exactly what `js_closure_callN` passes. An arrow ignores the receiver; an
/// ordinary function binds it (a sloppy body coerces it in its own
/// prologue). Bound/rest/padded calls retain their full dispatcher semantics.
#[unsafe(no_mangle)]
pub extern "C" fn js_closure_resolve_plain_direct_call(
    closure: *const ClosureHeader,
    arity: u32,
) -> *const u8 {
    let Some(info) = resolve_direct_info(closure, arity) else {
        return std::ptr::null();
    };
    let func_ptr = info.code;
    let Some(trusted) = crate::closure::info_trusted_direct(info) else {
        return func_ptr;
    };
    let actual_capture_count = unsafe { real_capture_count((*closure).capture_count) };
    if actual_capture_count != trusted.capture_count {
        return func_ptr;
    }
    let mut mask = trusted.boxed_capture_mask;
    while mask != 0 {
        let index = mask.trailing_zeros();
        let box_ptr = crate::closure::js_closure_get_capture_bits(closure, index)
            & crate::value::POINTER_MASK;
        if !crate::r#box::scope::is_capture_cell_ptr(box_ptr) {
            return func_ptr;
        }
        mask &= mask - 1;
    }
    trusted.func_ptr
}

/// Resolve only a compiler-private versioned-loop callback clone. A runtime
/// closure must match the registered capture layout exactly; any other arrow,
/// ordinary function, rest/padded call, or forged capture falls back.
#[unsafe(no_mangle)]
pub extern "C" fn js_closure_resolve_versioned_loop_direct_call(
    closure: *const ClosureHeader,
    arity: u32,
) -> *const u8 {
    let Some(info) = resolve_direct_info(closure, arity) else {
        return std::ptr::null();
    };
    if info.flags & crate::closure::FN_ARROW == 0 {
        return std::ptr::null();
    }
    let Some(target) = crate::closure::info_versioned_loop_direct(info) else {
        return std::ptr::null();
    };
    let actual_capture_count = unsafe { real_capture_count((*closure).capture_count) };
    if actual_capture_count != target.capture_count {
        return std::ptr::null();
    }
    let mut mask = target.boxed_capture_mask;
    while mask != 0 {
        let index = mask.trailing_zeros();
        let box_ptr = crate::closure::js_closure_get_capture_bits(closure, index)
            & crate::value::POINTER_MASK;
        if !crate::r#box::scope::is_capture_cell_ptr(box_ptr) {
            return std::ptr::null();
        }
        mask &= mask - 1;
    }
    target.func_ptr
}

#[cfg(test)]
mod tests {
    use super::*;

    // A capture-less body behind a real `ClosureHeader`, the same way
    // `array/tests.rs` and `array/typed_array_receiver_tests.rs` build theirs.
    extern "C" fn add3(
        _c: *const ClosureHeader,
        _this: crate::closure::JsThis,
        a: f64,
        b: f64,
        c: f64,
    ) -> f64 {
        a * 100.0 + b * 10.0 + c
    }

    extern "C" fn ordinary3(
        _c: *const ClosureHeader,
        _this: crate::closure::JsThis,
        a: f64,
        b: f64,
        c: f64,
    ) -> f64 {
        a + b + c
    }

    extern "C" fn rest_body(
        _c: *const ClosureHeader,
        _this: crate::closure::JsThis,
        _a: f64,
        _rest: f64,
    ) -> f64 {
        0.0
    }

    extern "C" fn trusted_add3(
        _c: *const ClosureHeader,
        _this: crate::closure::JsThis,
        a: f64,
        b: f64,
        c: f64,
    ) -> f64 {
        a * 100.0 + b * 10.0 + c
    }

    extern "C" fn boxed1(
        _c: *const ClosureHeader,
        _this: crate::closure::JsThis,
        value: f64,
    ) -> f64 {
        value
    }

    extern "C" fn trusted_boxed1(
        _c: *const ClosureHeader,
        _this: crate::closure::JsThis,
        value: f64,
    ) -> f64 {
        value
    }

    extern "C" fn versioned_source(
        _c: *const ClosureHeader,
        _this: crate::closure::JsThis,
        value: f64,
    ) -> f64 {
        value
    }

    extern "C" fn versioned_boxed1(_c: *const ClosureHeader, value: f64, _deopt: *mut u64) -> f64 {
        value
    }

    use crate::closure::{JsFunctionInfo, FN_ARROW};
    use crate::codegen_abi::{JsBody1, JsBody2, JsBody3};
    type C = ClosureHeader;

    const ADD3: JsFunctionInfo = JsFunctionInfo::of(add3 as JsBody3<C>).with_flags(FN_ARROW);
    static ADD3_ARROW: JsFunctionInfo = ADD3;
    static ADD3_TRUSTED: JsFunctionInfo = ADD3.with_trusted_direct(trusted_add3 as *const u8, 0, 0);
    static ORDINARY3: JsFunctionInfo = JsFunctionInfo::of(ordinary3 as JsBody3<C>);
    static REST_ARROW: JsFunctionInfo = JsFunctionInfo::of(rest_body as JsBody2<C>)
        .with_rest(1)
        .with_flags(FN_ARROW);
    static BOXED1: JsFunctionInfo = JsFunctionInfo::of(boxed1 as JsBody1<C>)
        .with_flags(FN_ARROW)
        .with_trusted_direct(trusted_boxed1 as *const u8, 1, 1);
    static VERSIONED: JsFunctionInfo = JsFunctionInfo::of(versioned_source as JsBody1<C>)
        .with_flags(FN_ARROW)
        .with_versioned_loop(versioned_boxed1 as *const u8, 1, 1);

    fn closure_for(info: &'static JsFunctionInfo) -> *const ClosureHeader {
        crate::closure::js_closure_alloc(info, 0)
    }

    #[test]
    fn exported_resolver_admits_directly_callable_bodies() {
        let arrow = closure_for(&ADD3_ARROW);
        assert_eq!(
            js_closure_resolve_plain_direct_call(arrow, 3),
            add3 as *const u8
        );
        let trusted = closure_for(&ADD3_TRUSTED);
        assert_eq!(
            js_closure_resolve_plain_direct_call(trusted, 3),
            trusted_add3 as *const u8
        );
        assert!(js_closure_resolve_plain_direct_call(trusted, 2).is_null());

        // An ordinary function is as directly callable as an arrow: the
        // caller passes the plain-call `undefined` receiver itself.
        let ordinary = closure_for(&ORDINARY3);
        assert_eq!(
            js_closure_resolve_plain_direct_call(ordinary, 3),
            ordinary3 as *const u8
        );

        let rest = closure_for(&REST_ARROW);
        assert!(js_closure_resolve_plain_direct_call(rest, 3).is_null());

        for sentinel in [
            &crate::closure::BOUND_METHOD_INFO,
            &crate::closure::BOUND_FUNCTION_INFO,
        ] {
            let bound = closure_for(sentinel);
            assert!(js_closure_resolve_plain_direct_call(bound, 3).is_null());
        }
    }

    #[test]
    fn trusted_target_requires_the_registered_capture_layout() {
        let wrong_count = closure_for(&BOXED1);
        assert_eq!(
            js_closure_resolve_plain_direct_call(wrong_count, 1),
            boxed1 as *const u8,
            "a wrong capture count must retain the checked public body"
        );

        let non_box = crate::closure::js_closure_alloc(&BOXED1, 1);
        crate::closure::js_closure_set_capture_bits(non_box, 0, crate::value::TAG_UNDEFINED);
        assert_eq!(
            js_closure_resolve_plain_direct_call(non_box, 1),
            boxed1 as *const u8,
            "a non-box payload must retain the checked public body"
        );

        let valid = crate::closure::js_closure_alloc(&BOXED1, 1);
        let cell = crate::r#box::js_box_alloc_bits(crate::value::TAG_UNDEFINED as i64);
        crate::closure::js_closure_set_box_capture_ptr(valid, 0, cell as i64);
        assert_eq!(
            js_closure_resolve_plain_direct_call(valid, 1),
            trusted_boxed1 as *const u8,
            "the exact compiler-installed layout must select the private body"
        );
    }

    #[test]
    fn versioned_target_is_exact_and_fails_closed() {
        let wrong_count = closure_for(&VERSIONED);
        assert!(js_closure_resolve_versioned_loop_direct_call(wrong_count, 1).is_null());

        let non_box = crate::closure::js_closure_alloc(&VERSIONED, 1);
        crate::closure::js_closure_set_capture_bits(non_box, 0, crate::value::TAG_UNDEFINED);
        assert!(js_closure_resolve_versioned_loop_direct_call(non_box, 1).is_null());

        let valid = crate::closure::js_closure_alloc(&VERSIONED, 1);
        let cell = crate::r#box::js_box_alloc_bits(crate::value::TAG_UNDEFINED as i64);
        crate::closure::js_closure_set_box_capture_ptr(valid, 0, cell as i64);
        assert_eq!(
            js_closure_resolve_versioned_loop_direct_call(valid, 1),
            versioned_boxed1 as *const u8
        );
        assert!(js_closure_resolve_versioned_loop_direct_call(valid, 0).is_null());
    }
}
