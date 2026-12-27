use super::super::spread_site::{
    js_object_literal_site, js_object_spread_site_define, js_object_spread_site_learn, Memo,
    MAX_LEARNS,
};
use super::*;

unsafe fn receiver(value: f64) -> *mut ObjectHeader {
    crate::value::js_nanbox_get_pointer(value) as *mut ObjectHeader
}

unsafe fn text(name: &str) -> *mut crate::StringHeader {
    crate::string::js_string_from_bytes(name.as_ptr(), name.len() as u32)
}

unsafe fn object(entries: &[(&str, f64)]) -> f64 {
    let object = js_object_alloc_plain(entries.len() as u32);
    for &(name, value) in entries {
        js_object_set_field_by_name(object, text(name), value);
    }
    crate::value::js_nanbox_pointer(object as i64)
}

/// The keys in property order, each with its value.
unsafe fn entries(value: f64) -> Vec<(String, f64)> {
    let keys = object_keys(receiver(value));
    (0..keys.count())
        .map(|at| {
            let mut scratch = [0; crate::value::SHORT_STRING_MAX_LEN];
            let name = crate::string::js_string_key_bytes(keys.get(at), &mut scratch).unwrap();
            let name = String::from_utf8(name.to_vec()).unwrap();
            let field = js_object_get_field_by_name(receiver(value), text(&name));
            (name, f64::from_bits(field.bits()))
        })
        .collect()
}

/// One literal `{ <head keys>, ...source, <tail keys> }`, evaluated as
/// compiled code does.
#[derive(Default)]
struct Literal {
    start: Site,
    merge: MergeSite,
    memos: [Memo; 4],
}

impl Literal {
    /// The result, and whether it was born on the layout the merge site
    /// remembers.
    unsafe fn eval(&self, head: &[(&str, f64)], source: f64, tail: &[(&str, f64)]) -> (f64, bool) {
        let mut learn = u64::MAX;
        let mut memos = self.memos.iter();
        let mut define = |literal: f64, keys: &[(&str, f64)], learn: u64| {
            for (&(name, value), memo) in keys.iter().zip(&mut memos) {
                let key = f64::from_bits(crate::JSValue::string_ptr(text(name)).bits());
                js_object_spread_site_define(literal, key, value, memo, &learn);
            }
        };
        let count = (head.len() + tail.len()) as u32;
        let literal = js_object_literal_site(count, &self.start, &mut learn);
        define(literal, head, learn);
        if learn > NOT_LEARNED {
            js_object_spread_site_learn(literal, learn, &self.start);
        }
        let hit = known(literal, source, &self.merge).is_some();
        let result = js_object_spread_merge_site(
            literal,
            source,
            tail.len() as u32,
            &self.merge,
            &mut learn,
        );
        define(result, tail, learn);
        if learn > NOT_LEARNED {
            js_object_spread_merge_site_learn(result, learn, &self.merge);
        }
        (result, hit && learn == BORN)
    }
}

fn expected(pairs: &[(&str, f64)]) -> Vec<(String, f64)> {
    pairs
        .iter()
        .map(|&(name, value)| (name.to_string(), value))
        .collect()
}

#[test]
fn a_spread_after_static_keys_is_born_whole() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        let source = object(&[("merge_a", 1.0), ("merge_b", 2.0)]);
        for i in 0..4 {
            let i = i as f64;
            let (result, known) = literal.eval(&[("merge_h", i)], source, &[("merge_t", i + 0.5)]);
            assert!(i < 2.0 || known, "evaluation {i}");
            assert_eq!(
                entries(result),
                expected(&[
                    ("merge_h", i),
                    ("merge_a", 1.0),
                    ("merge_b", 2.0),
                    ("merge_t", i + 0.5)
                ])
            );
        }
        assert_eq!(
            entries(source),
            expected(&[("merge_a", 1.0), ("merge_b", 2.0)])
        );
    }
}

/// A source key the literal has already keeps its position and takes the
/// source's value; a later definition of it wins again.
#[test]
fn a_repeated_key_takes_the_later_value_in_the_first_position() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        let source = object(&[("twice_new", 7.0), ("twice_b", 8.0), ("twice_a", 9.0)]);
        let head = [("twice_a", 1.0), ("twice_b", 2.0)];
        let mut hits = 0;
        for i in 0..4 {
            let (result, known) = literal.eval(&head, source, &[("twice_b", i as f64)]);
            hits += known as u32;
            assert_eq!(
                entries(result),
                expected(&[("twice_a", 9.0), ("twice_b", i as f64), ("twice_new", 7.0)])
            );
        }
        assert!(hits >= 2);
    }
}

/// A pair reported again after a birth that found no room, or because its
/// layout is deprecated, leaves the room for the pairs the site meets later.
#[test]
fn a_pair_learned_again_is_not_counted() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        let learned = || literal.merge[WAYS].load(Ordering::Relaxed);
        let eval = |source, tail| literal.eval(&[("again_h", 0.0)], source, &[("again_t", tail)]);
        let source = object(&[("again_a", 1.0)]);
        for _ in 0..3 {
            eval(source, 2.0);
        }
        let (result, born) = eval(source, 2.0);
        assert!(born);
        let count = learned();
        let entry = &*(literal.merge[0].load(Ordering::Relaxed) as usize as *const Merge);
        let words = entry.literal as u64 | (entry.source as u64) << 32;
        for _ in 0..MAX_LEARNS + 8 {
            js_object_spread_merge_site_learn(result, words, &literal.merge);
        }
        assert_eq!(learned(), count);
        assert!(eval(source, 2.0).1);

        assert!(eval(source, object(&[("again_child", 1.0)])).1);
        assert!(!eval(source, 2.0).1);
        let (result, born) = eval(source, 3.0);
        assert!(born);
        assert_eq!(
            entries(result),
            expected(&[("again_h", 0.0), ("again_a", 1.0), ("again_t", 3.0)])
        );
        assert_eq!(learned(), count);

        let other = object(&[("again_b", 1.0)]);
        assert!(!eval(other, 2.0).1);
        assert!(eval(other, 2.0).1);
        assert_eq!(learned(), count + 1);
    }
}

#[test]
fn a_site_stops_learning() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        for i in 0..MAX_LEARNS + 8 {
            let name = format!("bound_{i}");
            let (result, _) = literal.eval(&[("bound_h", 1.0)], object(&[(&name, 2.0)]), &[]);
            assert_eq!(entries(result), expected(&[("bound_h", 1.0), (&name, 2.0)]));
        }
        assert_eq!(literal.merge[WAYS].load(Ordering::Relaxed), MAX_LEARNS);
    }
}
