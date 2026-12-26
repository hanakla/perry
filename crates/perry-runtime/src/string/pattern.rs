//! An array pattern whose source is a string.
use super::*;
use crate::value::{JSValue, SHORT_STRING_MAX_LEN, TAG_UNDEFINED};

/// [`crate::array::js_iterable_pattern_elements`] for a string: one code point
/// per element (ECMA-262 22.1.5.1), as an inline string. Reads no byte past the
/// last element. `false` for every other value, and for an element that is not
/// UTF-8: a lone surrogate has no inline form (`js_string_new_sso`).
pub(crate) unsafe fn write_string_pattern_elements(
    value: f64,
    count: usize,
    out: *mut f64,
) -> bool {
    let mut scratch = [0; SHORT_STRING_MAX_LEN];
    let bytes: &[u8] = match str_bytes_from_jsvalue(value, &mut scratch) {
        Some((_, 0)) => &[],
        Some((data, len)) => slice::from_raw_parts(data, len as usize),
        None => return false,
    };
    let mut at = 0;
    for position in 0..count {
        let element = if at == bytes.len() {
            f64::from_bits(TAG_UNDEFINED)
        } else {
            let end = (at + wtf8_step(bytes, at).0).min(bytes.len());
            let code_point = &bytes[at..end];
            if code_point[0] >= 0x80 && str::from_utf8(code_point).is_err() {
                return false;
            }
            at = end;
            f64::from_bits(JSValue::short_string_unchecked(code_point).bits())
        };
        // GC_STORE_AUDIT(STACK): an inline string or `undefined`, never a heap reference.
        *out.add(position) = element;
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The bytes of the three elements, `None` for `undefined`.
    fn read(value: f64) -> Option<[Option<Vec<u8>>; 3]> {
        let mut out = [0.0; 3];
        unsafe { write_string_pattern_elements(value, 3, out.as_mut_ptr()) }.then(|| {
            out.map(|element| {
                assert!(!JSValue::from_bits(element.to_bits()).is_string());
                with_string_value_bytes(element, <[u8]>::to_vec)
            })
        })
    }

    fn heap(bytes: &[u8]) -> f64 {
        let string = js_string_from_bytes(bytes.as_ptr(), bytes.len() as u32);
        f64::from_bits(JSValue::string_ptr(string).bits())
    }

    #[test]
    fn a_pattern_reads_code_points_in_both_representations() {
        let some = |s: &str| Some(s.as_bytes().to_vec());
        for (text, expected) in [
            ("", [None, None, None]),
            ("a\u{e9}", [some("a"), some("\u{e9}"), None]),
            ("\u{1f600}b", [some("\u{1f600}"), some("b"), None]),
        ] {
            let inline = JSValue::try_short_string(text.as_bytes()).unwrap();
            assert_eq!(read(f64::from_bits(inline.bits())).unwrap(), expected);
            assert_eq!(read(heap(text.as_bytes())).unwrap(), expected);
        }
    }

    #[test]
    fn a_pattern_declines_a_lone_surrogate_that_it_reads() {
        assert!(read(heap(b"a\xed\xa0\xbdbc")).is_none());
        assert!(read(heap(b"abc\xed\xa0\xbd")).is_some());
        assert!(read(3.0).is_none());
    }
}
