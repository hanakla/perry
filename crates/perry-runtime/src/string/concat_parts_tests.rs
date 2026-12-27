use super::*;
use crate::value::{JSValue, STRING_TAG};

fn inline(text: &[u8]) -> f64 {
    f64::from_bits(JSValue::short_string_unchecked(text).bits())
}

fn heap(text: &str) -> f64 {
    f64::from_bits(STRING_TAG | js_string_from_str(text) as u64)
}

fn bytes(s: *const StringHeader) -> Vec<u8> {
    unsafe { std::slice::from_raw_parts(string_data(s), (*s).byte_len as usize).to_vec() }
}

fn value(v: f64) -> ConcatPartSlot {
    ConcatPartSlot {
        word: v.to_bits(),
        part_meta: CONCAT_PART_VALUE,
    }
}

/// A literal operand over `text`, which must outlive the call.
fn literal(text: &'static str) -> ConcatPartSlot {
    ConcatPartSlot {
        word: text.as_ptr() as u64,
        part_meta: text.len() as u64 | ((text.encode_utf16().count() as u64) << 32),
    }
}

/// A string value as an unshared heap string.
fn heap_form(v: f64) -> *mut StringHeader {
    let value = JSValue::from_bits(v.to_bits());
    if !value.is_short_string() {
        return value.as_string_ptr() as *mut StringHeader;
    }
    let mut buf = [0u8; crate::value::SHORT_STRING_MAX_LEN];
    let len = value.short_string_to_buf(&mut buf);
    js_string_from_wtf8_bytes(buf.as_ptr(), len as u32)
}

/// The parts entry's result as a heap string, checked against the two-pass
/// arm: same representation, same text.
fn parts_call(parts: &[ConcatPartSlot]) -> *mut StringHeader {
    let is_inline = |v: f64| JSValue::from_bits(v.to_bits()).is_short_string();
    let measured = concat_parts_measured::<MAX_PARTS, false>(parts.as_ptr(), parts.len());
    let measured_text = bytes(heap_form(measured));
    let agree = |value: f64| {
        assert_eq!(is_inline(value), is_inline(measured));
        let result = heap_form(value);
        assert_eq!(bytes(result), measured_text);
        result
    };
    match parts.len() {
        2 => agree(js_string_concat_parts_2(parts.as_ptr())),
        3 => agree(js_string_concat_parts_3(parts.as_ptr())),
        4 => agree(js_string_concat_parts_4(parts.as_ptr())),
        5 => agree(js_string_concat_parts_5(parts.as_ptr())),
        _ => ptr::null_mut(),
    };
    agree(js_string_concat_parts(parts.as_ptr(), parts.len() as i32))
}

fn chain_call(values: &[f64]) -> *mut StringHeader {
    super::super::concat::js_string_concat_chain(values.as_ptr(), values.len() as i32)
}

fn same_string(a: *const StringHeader, b: *const StringHeader) {
    unsafe {
        assert_eq!(bytes(a), bytes(b));
        assert_eq!((*a).utf16_len, (*b).utf16_len);
        assert_eq!(
            (*a).flags & STRING_FLAG_HAS_LONE_SURROGATES,
            (*b).flags & STRING_FLAG_HAS_LONE_SURROGATES
        );
        assert_eq!((*a).refcount, 0);
        assert_eq!((*a).capacity, (*a).byte_len);
    }
}

#[test]
fn parts_agree_with_the_chain_on_every_value_kind() {
    let numbers = [
        0.0,
        -0.0,
        1.0,
        -1.0,
        9.0,
        10.0,
        99.0,
        100.0,
        999_999_999.0,
        1_000_000_000.0,
        2_147_483_647.0,
        -2_147_483_648.0,
        4_294_967_295.0,
        4_294_967_296.0,
        -4_294_967_295.0,
        1e15,
        1e21,
        1.5,
        -0.25,
        1e-7,
        f64::NAN,
        f64::INFINITY,
        f64::NEG_INFINITY,
        f64::MAX,
    ];
    for number in numbers {
        let literal_chain = chain_call(&[heap("item-"), number, heap(";")]);
        let literal_parts = parts_call(&[literal("item-"), value(number), literal(";")]);
        same_string(literal_parts, literal_chain);
    }
    // Heap, inline and empty operands around a number.
    let operands: [f64; 6] = [
        heap("heap-string"),
        inline(b"ab"),
        inline(b""),
        heap(""),
        heap("é€😀"),
        inline("é".as_bytes()),
    ];
    for operand in operands {
        let a = parts_call(&[literal("x"), value(operand), value(42.0), literal("y")]);
        let b = chain_call(&[heap("x"), operand, 42.0, heap("y")]);
        same_string(a, b);
    }
}

#[test]
fn other_value_kinds_give_chain_results() {
    let others = [
        f64::from_bits(0x7FFC_0000_0000_0001),
        f64::from_bits(0x7FFC_0000_0000_0002),
        f64::from_bits(0x7FFC_0000_0000_0004),
        f64::from_bits(0x7FFC_0000_0000_0003),
        f64::from(7),
        f64::from(-7),
    ];
    for other in others {
        let a = parts_call(&[literal("<"), value(other), literal(">")]);
        let b = chain_call(&[heap("<"), other, heap(">")]);
        same_string(a, b);
    }
}

#[test]
fn literal_and_value_boundaries_around_surrogates() {
    // A lone high surrogate in a heap operand followed by a lone low one joins
    // into the astral scalar, exactly as the chain's canonicalization does.
    let high = js_string_from_wtf8_bytes([0xED, 0xA0, 0xBD].as_ptr(), 3);
    let low = js_string_from_wtf8_bytes([0xED, 0xB8, 0x80].as_ptr(), 3);
    let high_box = f64::from_bits(STRING_TAG | high as u64);
    let low_box = f64::from_bits(STRING_TAG | low as u64);
    let joined = parts_call(&[value(high_box), value(low_box)]);
    assert_eq!(bytes(joined), "😀".as_bytes());
    assert_eq!(unsafe { (*joined).utf16_len }, 2);
    assert_eq!(
        unsafe { (*joined).flags } & STRING_FLAG_HAS_LONE_SURROGATES,
        0
    );
    // A lone surrogate next to literals stays lone, with its flag.
    let lone = parts_call(&[literal("a"), value(high_box), literal("b")]);
    assert_eq!(bytes(lone), vec![b'a', 0xED, 0xA0, 0xBD, b'b']);
    assert_ne!(
        unsafe { (*lone).flags } & STRING_FLAG_HAS_LONE_SURROGATES,
        0
    );
    let reference = chain_call(&[heap("a"), high_box, heap("b")]);
    same_string(lone, reference);
    // Multi-byte literals carry their own UTF-16 length.
    let wide = parts_call(&[literal("é€😀"), value(1.0), literal("😀")]);
    assert_eq!(bytes(wide), "é€😀1😀".as_bytes());
    assert_eq!(unsafe { (*wide).utf16_len }, 1 + 1 + 2 + 1 + 2);
}

#[test]
fn empty_literals_and_32_parts() {
    let empty = parts_call(&[literal(""), literal("")]);
    assert_eq!(bytes(empty), b"");
    let mut slots = vec![literal("ab"); 32];
    slots[5] = value(12345.0);
    slots[31] = value(heap("end"));
    let mut expected = String::new();
    for i in 0..32 {
        expected.push_str(match i {
            5 => "12345",
            31 => "end",
            _ => "ab",
        });
    }
    assert_eq!(bytes(parts_call(&slots)), expected.as_bytes());
    // Counts that select each scratch size.
    for count in [2, 4, 5, 8, 9, 31] {
        let slots = vec![literal("z"); count];
        assert_eq!(bytes(parts_call(&slots)), vec![b'z'; count]);
    }
}

#[test]
fn very_long_results_cross_the_copy_thresholds() {
    for len in [15usize, 16, 17, 31, 32, 33, 4096, 100_000] {
        let text = "q".repeat(len);
        let long = heap(&text);
        let a = parts_call(&[literal("item-"), value(long), literal(";"), value(7.0)]);
        assert_eq!(unsafe { (*a).byte_len } as usize, len + 5 + 1 + 1);
        let out = bytes(a);
        assert!(out.starts_with(b"item-q") && out.ends_with(b"q;7"));
    }
}

#[test]
fn a_refused_no_collect_allocation_takes_the_rooted_copy() {
    // Heap operands must survive a collecting allocation: drive the cold arm
    // directly with a payload pointer taken before the collection.
    let scope = crate::gc::RuntimeHandleScope::new();
    let kept = scope.root_string_ptr(js_string_from_str("kept-across-collection"));
    let boxed = || f64::from_bits(STRING_TAG | kept.get_raw_const_ptr::<StringHeader>() as u64);
    let slots = [literal("<"), value(boxed()), value(5.0), literal(">")];
    let mut piece_ptrs: [*const u8; 4] = [std::ptr::null(); 4];
    let mut piece_lens: [u32; 4] = [0; 4];
    let text = "kept-across-collection";
    piece_ptrs[0] = b"<".as_ptr();
    piece_lens[0] = 1;
    piece_ptrs[1] = string_data(kept.get_raw_const_ptr::<StringHeader>());
    piece_lens[1] = text.len() as u32;
    let five = b"5";
    piece_ptrs[2] = five.as_ptr();
    piece_lens[2] = 1;
    piece_ptrs[3] = b">".as_ptr();
    piece_lens[3] = 1;
    let total = 1 + text.len() as u32 + 1 + 1;
    let result = concat_parts_rooted_copy::<4>(
        slots.as_ptr(),
        4,
        &mut piece_ptrs,
        &piece_lens,
        &[0u32; 4],
        total,
        total,
        STRING_FLAG_WTF8_VALIDATED,
    );
    assert_eq!(bytes(result), format!("<{text}5>").as_bytes());
}

#[test]
fn literal_value_box_matches_the_fused_value_box() {
    use super::super::concat::js_string_concat_value_box;
    let prefixes: [(&'static str, f64); 4] = [
        ("k", heap("k")),
        ("item-", heap("item-")),
        ("user_id_", heap("user_id_")),
        ("abcd", heap("abcd")),
    ];
    let values = [
        0.0,
        7.0,
        42.0,
        99_999.0,
        100_000.0,
        750_000.0,
        4_294_967_295.0,
        4_294_967_296.0,
        -1.0,
        -0.0,
        1.5,
        f64::NAN,
        f64::INFINITY,
        1e21,
    ];
    for (text, prefix_box) in prefixes {
        let prefix = (prefix_box.to_bits() & 0x0000_FFFF_FFFF_FFFF) as *const StringHeader;
        for (v, eligible) in values
            .iter()
            .flat_map(|v| [(*v, 0), (*v, CONCAT_LIT_MEMO_ELIGIBLE)])
        {
            let meta = text.len() as u64 | ((text.len() as u64) << 32) | eligible;
            let new = js_string_concat_lit_value_box(text.as_ptr(), meta, v);
            let old = js_string_concat_value_box(prefix, v);
            let text_of = |boxed: f64| -> Vec<u8> {
                let bits = boxed.to_bits();
                if JSValue::from_bits(bits).is_short_string() {
                    let mut buf = [0u8; crate::value::SHORT_STRING_MAX_LEN];
                    let len = JSValue::from_bits(bits).short_string_to_buf(&mut buf);
                    buf[..len].to_vec()
                } else {
                    bytes((bits & 0x0000_FFFF_FFFF_FFFF) as *const StringHeader)
                }
            };
            let joined = text_of(new);
            assert_eq!(joined, text_of(old), "{text}+{v}");
            assert_eq!(
                JSValue::from_bits(new.to_bits()).is_short_string(),
                joined.len() <= crate::value::SHORT_STRING_MAX_LEN,
                "{text}+{v}: inline/heap representation"
            );
        }
    }
    // A non-number takes the ToString arm.
    let meta = 1u64 | (1u64 << 32);
    let joined = js_string_concat_lit_value_box(b"k".as_ptr(), meta, heap("tail"));
    let ptr = (joined.to_bits() & 0x0000_FFFF_FFFF_FFFF) as *const StringHeader;
    assert_eq!(bytes(ptr), b"ktail");
}

#[test]
fn long_operands_around_the_window_limit_keep_every_operand() {
    // `total` counts the operands behind the first long one, which the pass
    // looks at before it copies.
    for total in 505..=520 {
        let first = "é".repeat(100);
        let last = "r".repeat(total - 200 - 6);
        let out = parts_call(&[
            value(heap(&first)),
            literal("-"),
            value(1234.0),
            literal("-"),
            value(heap(&last)),
        ]);
        assert_eq!(bytes(out), format!("{first}-1234-{last}").as_bytes());
        assert_eq!(unsafe { (*out).utf16_len } as usize, total - 100);
    }
    let long = "s".repeat(480);
    let out = parts_call(&[value(heap(&long)), value(-0.5), value(heap(&long))]);
    assert_eq!(bytes(out), format!("{long}-0.5{long}").as_bytes());
}

#[test]
fn a_primitive_word_is_an_operand_of_the_pass() {
    use crate::value::{TAG_FALSE, TAG_NULL, TAG_TRUE, TAG_UNDEFINED};
    let long = "w".repeat(40);
    for (tag, word) in [
        (TAG_TRUE, "true"),
        (TAG_FALSE, "false"),
        (TAG_NULL, "null"),
        (TAG_UNDEFINED, "undefined"),
    ] {
        let slot = || value(f64::from_bits(tag));
        for (parts, expected) in [
            (vec![slot()], word.to_string()),
            (
                vec![literal("a"), slot(), literal("b")],
                format!("a{word}b"),
            ),
            (vec![value(heap(&long)), slot()], format!("{long}{word}")),
        ] {
            assert_eq!(bytes(parts_call(&parts)), expected.as_bytes());
        }
    }
}

/// Each way a literal is copied, by its length: a word, overlapping words, a
/// call past 32 bytes, and the general path past the window's limit.
#[test]
fn a_literal_of_any_length_joins_an_integer() {
    let letters: String = ('a'..='z').cycle().take(513).collect();
    for blen in (1..=40).chain(511..=513) {
        let literal = &letters[..blen];
        let meta = blen as u64 | ((blen as u64) << 32);
        for value in [0i32, 7, 42, 1999, 12_345_678, 99_999_999, 123_456_789, -5] {
            let expected = format!("{literal}{value}");
            let joined = js_string_concat_lit_value_box(literal.as_ptr(), meta, value.into());
            let joined = JSValue::from_bits(joined.to_bits());
            assert_eq!(
                joined.is_short_string(),
                expected.len() <= crate::value::SHORT_STRING_MAX_LEN,
                "{expected}"
            );
            if joined.is_short_string() {
                let mut buf = [0u8; crate::value::SHORT_STRING_MAX_LEN];
                let len = joined.short_string_to_buf(&mut buf);
                assert_eq!(&buf[..len], expected.as_bytes());
                continue;
            }
            let text = joined.as_string_ptr();
            assert_eq!(bytes(text), expected.as_bytes());
            assert_eq!(unsafe { (*text).utf16_len } as usize, expected.len());
        }
    }
}

#[test]
fn digit_pair_formatter_is_exact() {
    let mut buf = [0u8; 32];
    for n in 0..=10_000_000u32 {
        let len = fast_itoa_u32(n, &mut buf);
        let text = n.to_string();
        assert_eq!(&buf[..len], text.as_bytes(), "{n}");
    }
    // Digit-count boundaries and extremes, plus a deterministic spread.
    let mut samples = vec![
        u32::MAX,
        u32::MAX - 1,
        99,
        100,
        101,
        999,
        1000,
        9_999_999,
        10_000_000,
    ];
    let mut x = 0x9E37_79B9u32;
    for _ in 0..200_000 {
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        samples.push(x);
    }
    for p in 1..10u32 {
        samples.push(10u32.pow(p) - 1);
        samples.push(10u32.pow(p));
    }
    for n in samples {
        let len = fast_itoa_u32(n, &mut buf);
        assert_eq!(&buf[..len], n.to_string().as_bytes(), "{n}");
    }
}

#[test]
fn decimal_word_is_exact_below_its_bound() {
    let check = |n: u32| {
        let (word, len) = super::super::concat_window::decimal_word(n);
        assert_eq!(&word.to_le_bytes()[..len], n.to_string().as_bytes(), "{n}");
    };
    // Every lane value in both halves, then every digit count's edges.
    for n in 0..10_000 {
        check(n);
        check(n * 10_000 + 9_999 - n);
    }
    for power in 0..8 {
        let n = 10u32.pow(power);
        check(n - 1);
        check(n);
    }
    check(99_999_999);
}

#[test]
fn texts_around_the_window_limit_keep_every_operand() {
    // The one-pass build gives up partway through an operand here, and the
    // two-pass path must start over from the first one.
    for len in 470..=520 {
        let text = "q".repeat(len);
        let long = heap(&text);
        let out = bytes(parts_call(&[
            literal("<"),
            value(long),
            value(4_294_967_295.0),
            value(-1.5e-7),
            literal(">"),
        ]));
        assert_eq!(
            out,
            format!("<{text}4294967295-1.5e-7>").as_bytes(),
            "{len}"
        );
    }
}

/// The register form of a value or short literal operand.
fn short(slot: ConcatPartSlot) -> (u64, u64) {
    if slot.part_meta == CONCAT_PART_VALUE {
        return (slot.word, slot.part_meta);
    }
    let len = lit_blen(slot.part_meta) as usize;
    let mut text = [0u8; 8];
    text[..len].copy_from_slice(unsafe { std::slice::from_raw_parts(slot.word as *const u8, len) });
    (u64::from_le_bytes(text), len as u64)
}

#[test]
fn the_register_entries_agree_with_the_parts_entry() {
    let agree = |value: f64, parts: &[ConcatPartSlot]| {
        let expected = parts_call(parts);
        let is_inline = JSValue::from_bits(value.to_bits()).is_short_string();
        assert_eq!(
            is_inline,
            JSValue::from_bits(
                js_string_concat_parts(parts.as_ptr(), parts.len() as i32).to_bits()
            )
            .is_short_string()
        );
        same_string(heap_form(value), expected);
    };
    let operands = || {
        [
            literal(""),
            literal("a"),
            literal("12345678"),
            value(0.0),
            value(-0.0),
            value(1999.0),
            value(99_999_999.0),
            value(100_000_000.0),
            value(-1.0),
            value(-9_999_999.0),
            value(-10_000_000.0),
            value(-0.5),
            value(1.5),
            value(f64::NAN),
            value(f64::from_bits(0x7FFC_0000_0000_0001)),
            value(inline(b"")),
            value(inline(b"abcde")),
            value(inline("é".as_bytes())),
            value(heap("")),
            value(heap("heap-string")),
            value(heap("é€😀")),
        ]
    };
    for a in operands() {
        for b in operands() {
            let ((w0, m0), (w1, m1)) = (short(a), short(b));
            agree(js_string_concat_parts_short_2(w0, m0, w1, m1), &[a, b]);
            for c in operands() {
                let (w2, m2) = short(c);
                agree(
                    js_string_concat_parts_short_3(w0, m0, w1, m1, w2, m2),
                    &[a, b, c],
                );
            }
        }
    }
}

#[test]
fn a_result_cell_is_zero_past_its_text() {
    // Operands are stored as whole words, which reach past the text into the
    // cell's alignment padding.
    for digits in 6..14usize {
        let text = "12345678901234".split_at(digits).0;
        let long = parts_call(&[value(heap(text)), literal("")]);
        let (head, head_len) = short(literal(&"abcdefgh"[..digits.min(8)]));
        let (tail, tail_len) = short(literal(&"ijklmnop"[..digits - digits.min(8)]));
        let short = heap_form(js_string_concat_parts_short_2(
            head, head_len, tail, tail_len,
        ));
        for result in [long, short] {
            let payload = unsafe {
                let header = result.cast::<u8>().sub(crate::gc::GC_HEADER_SIZE);
                (*header.cast::<crate::gc::GcHeader>()).size as usize - crate::gc::GC_HEADER_SIZE
            };
            let used = std::mem::size_of::<StringHeader>() + digits;
            let tail = unsafe {
                std::slice::from_raw_parts(result.cast::<u8>().add(used), payload - used)
            };
            assert!(tail.iter().all(|b| *b == 0), "{digits}: {tail:?}");
        }
    }
}
