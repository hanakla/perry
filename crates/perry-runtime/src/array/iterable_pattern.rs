//! An array pattern whose source is not an Array.

/// Writes to `out` the `count` values that `[x, y, ...] = value` pulls from a
/// string or a `Set`: `undefined` where it has no more elements. Returns 0 for
/// every other value; what `out` then holds means nothing.
///
/// Valid only when no user code runs between the pulls. A program can replace
/// neither the `@@iterator` of the two prototypes nor their iterators' `next`,
/// and can give those iterators no `return` (`perry_abi::lock::LockHolder`).
/// Allocates nothing.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn js_iterable_pattern_elements(
    value: f64,
    count: u32,
    out: *mut f64,
) -> i32 {
    // An embedding host builds the iterator prototypes and does not lock them.
    #[cfg(feature = "native-host-objects")]
    if crate::gc::host_active() {
        return 0;
    }
    let count = count as usize;
    i32::from(
        if crate::JSValue::from_bits(value.to_bits()).is_any_string() {
            crate::string::pattern::write_string_pattern_elements(value, count, out)
        } else {
            crate::set::pattern::write_set_pattern_elements(value, count, out)
        },
    )
}

#[cfg(feature = "keepalive-anchors")]
#[used(compiler)]
static KEEP_ITERABLE_PATTERN_ELEMENTS: unsafe extern "C" fn(f64, u32, *mut f64) -> i32 =
    js_iterable_pattern_elements;
