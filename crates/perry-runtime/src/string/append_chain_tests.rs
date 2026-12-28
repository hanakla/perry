//! `js_string_append_chain`: what grows in place, what is copied, and what a
//! holder of the old text sees.

use super::concat_parts::ConcatPartSlot;
use super::*;
use crate::value::{JSValue, STRING_TAG, TAG_HOLE, TAG_NULL};

fn heap(text: &str) -> f64 {
    f64::from_bits(STRING_TAG | js_string_from_bytes(text.as_ptr(), text.len() as u32) as u64)
}

fn inline(text: &[u8]) -> f64 {
    f64::from_bits(JSValue::short_string_unchecked(text).bits())
}

fn literal(text: &'static str) -> ConcatPartSlot {
    ConcatPartSlot {
        word: text.as_ptr() as u64,
        part_meta: text.len() as u64 | ((text.encode_utf16().count() as u64) << 32),
    }
}

fn append(first: f64, rest: &[ConcatPartSlot]) -> f64 {
    let mut parts = vec![ConcatPartSlot::value(first)];
    parts.extend_from_slice(rest);
    js_string_append_chain(parts.as_ptr(), parts.len() as i32)
}

/// `dest` with `src` behind it, for the tests of one operand.
pub(super) fn append_heap_string(
    dest: *mut StringHeader,
    src: *const StringHeader,
) -> *mut StringHeader {
    append_text(dest, STRING_TAG | src as u64)
}

/// `dest` with the string value `src` behind it.
pub(super) fn append_text(dest: *mut StringHeader, src: u64) -> *mut StringHeader {
    let dest = f64::from_bits(STRING_TAG | dest as u64);
    header(append(dest, &[ConcatPartSlot::value(f64::from_bits(src))])).cast_mut()
}

fn header(value: f64) -> *const StringHeader {
    let value = JSValue::from_bits(value.to_bits());
    assert!(value.is_string());
    value.as_string_ptr()
}

fn text(value: f64) -> String {
    string_as_str(crate::value::js_jsvalue_to_string(value)).to_string()
}

/// A string with one owner and the reserve that an append gives it.
fn owned(content: &str) -> f64 {
    let (first, last) = content.split_at(content.len() - 1);
    let value = append(heap(first), &[ConcatPartSlot::value(heap(last))]);
    assert_eq!(unsafe { (*header(value)).refcount }, 1);
    value
}

#[test]
fn every_kind_of_operand_is_appended_in_place() {
    for (operand, want) in [
        (literal("["), "["),
        (literal("é😀"), "é😀"),
        (
            ConcatPartSlot::value(heap("a longer piece")),
            "a longer piece",
        ),
        (ConcatPartSlot::value(inline(b"ab")), "ab"),
        (ConcatPartSlot::value(inline("é".as_bytes())), "é"),
        (ConcatPartSlot::value(1234.0), "1234"),
        (ConcatPartSlot::value(-0.5), "-0.5"),
        (ConcatPartSlot::value(f64::from_bits(TAG_NULL)), "null"),
        // Through the shared ToString.
        (ConcatPartSlot::value(f64::from_bits(TAG_HOLE)), "undefined"),
    ] {
        // Long enough that the reserve holds the room of two numbers.
        let start = "0123456789".repeat(8);
        let accumulator = owned(&start);
        let joined = append(accumulator, &[operand, literal(","), operand]);
        assert_eq!(joined.to_bits(), accumulator.to_bits(), "{want}: copied");
        let expected = format!("{start}{want},{want}");
        assert_eq!(text(joined), expected);
        assert_eq!(
            unsafe { (*header(joined)).utf16_len } as usize,
            expected.encode_utf16().count()
        );
    }
}

#[test]
fn a_loop_copies_only_when_the_reserve_is_used_up() {
    let mut accumulator = inline(b"");
    let mut expected = String::new();
    let mut copies = 0;
    for i in 0..3000 {
        let before = accumulator.to_bits();
        let piece = heap(&format!("piece{i}"));
        accumulator = append(
            accumulator,
            &[
                literal("["),
                ConcatPartSlot::value(piece),
                literal("]"),
                ConcatPartSlot::value(f64::from(i)),
            ],
        );
        copies += u32::from(accumulator.to_bits() != before);
        expected.push_str(&format!("[piece{i}]{i}"));
    }
    assert_eq!(text(accumulator), expected);
    assert!(copies < 20, "{copies} copies in 3000 appends");
}

#[test]
fn another_holder_keeps_the_old_text() {
    let accumulator = owned("shared text");
    js_string_addref_if_heap_string(accumulator);
    let joined = append(accumulator, &[literal("["), ConcatPartSlot::value(7.0)]);
    assert_ne!(joined.to_bits(), accumulator.to_bits());
    assert_eq!(text(accumulator), "shared text");
    assert_eq!(text(joined), "shared text[7");
    // The copy has an owner of its own.
    let again = append(joined, &[literal("]"), literal("!")]);
    assert_eq!(again.to_bits(), joined.to_bits());
    assert_eq!(text(accumulator), "shared text");
}

#[test]
fn the_string_can_be_its_own_operand() {
    let accumulator = owned("0123456789abcdef0123456789");
    let own = ConcatPartSlot::value(accumulator);
    let joined = append(accumulator, &[own]);
    assert_eq!(joined.to_bits(), accumulator.to_bits());
    let twice = "0123456789abcdef0123456789".repeat(2);
    assert_eq!(text(joined), twice);
    // No room this time.
    let own = ConcatPartSlot::value(joined);
    let grown = append(joined, &[own, literal("|"), own]);
    assert_eq!(text(grown), format!("{twice}{twice}|{twice}"));
}

#[test]
fn an_empty_or_inline_start_gets_no_reserve() {
    for start in [heap(""), inline(b""), inline(b"ab")] {
        let long = append(start, &[literal("0123456789"), literal("0123456789")]);
        unsafe {
            assert_eq!((*header(long)).capacity, (*header(long)).byte_len);
            assert_eq!((*header(long)).refcount, 0);
        }
        let short = append(start, &[literal("x"), literal("y")]);
        assert!(JSValue::from_bits(short.to_bits()).is_short_string());
    }
}

#[test]
fn surrogates_meet_at_the_end_of_the_old_text() {
    let (high, low) = ([0xED, 0xA0, 0xBD], [0xED, 0xB8, 0x80]);
    let lone = |bytes: &[u8]| {
        let string = js_string_from_wtf8_bytes(bytes.as_ptr(), bytes.len() as u32);
        ConcatPartSlot::value(f64::from_bits(STRING_TAG | string as u64))
    };
    let accumulator = append(owned("some text"), &[lone(&high)]);
    let joined = append(accumulator, &[lone(&low)]);
    assert_eq!(text(joined), "some text😀");
    let twice = append(owned("some text"), &[lone(&high), lone(&low), literal("!")]);
    assert_eq!(text(twice), "some text😀!");
    assert_eq!(unsafe { (*header(twice)).utf16_len }, 12);
}
