use super::*;

/// The one string of a property name: compiled code passes it as the key, and
/// the key lists hold it, so a definition memo finds the key by identity.
unsafe fn atom(name: &str) -> *mut crate::StringHeader {
    let hash = crate::object::key_bytes_hash(name.as_ptr(), name.len());
    crate::string::js_string_pool_atom(name.as_ptr(), name.len() as u32, hash, 0)
}

unsafe fn receiver(value: f64) -> *mut ObjectHeader {
    crate::value::js_nanbox_get_pointer(value) as *mut ObjectHeader
}

unsafe fn object(entries: &[(&str, f64)]) -> f64 {
    let object = js_object_alloc_plain(entries.len() as u32);
    for &(name, value) in entries {
        js_object_set_field_by_name(object, atom(name), value);
    }
    crate::value::js_nanbox_pointer(object as i64)
}

unsafe fn get(value: f64, name: &str) -> f64 {
    f64::from_bits(js_object_get_field_by_name(receiver(value), atom(name)).bits())
}

unsafe fn word(value: f64) -> u32 {
    (*receiver(value)).shape_word()
}

/// One literal `{ ...source, <tail keys> }`, evaluated as compiled code does.
#[derive(Default)]
struct Literal {
    site: Site,
    memos: [Memo; 4],
}

impl Literal {
    /// The result, and whether it was born on the layout the site remembers.
    unsafe fn eval(&self, source: f64, tail: &[(&str, f64)]) -> (f64, bool) {
        let hit = known(source, &self.site).is_some();
        let mut learn = u64::MAX;
        let undefined = f64::from_bits(crate::value::TAG_UNDEFINED);
        let result =
            js_object_spread_site(undefined, source, tail.len() as u32, &self.site, &mut learn);
        for (&(name, value), memo) in tail.iter().zip(&self.memos) {
            let key = f64::from_bits(crate::JSValue::string_ptr(atom(name)).bits());
            js_object_spread_site_define(result, key, value, memo, &learn);
        }
        if learn > NOT_LEARNED {
            js_object_spread_site_learn(result, learn, &self.site);
        }
        (result, hit && learn == BORN)
    }

    fn learned(&self) -> u64 {
        self.site[WAYS].load(Ordering::Relaxed)
    }
}

#[test]
fn a_known_source_layout_births_the_result_layout() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        let source = object(&[("site_a", 1.0), ("site_b", 2.0)]);
        let (first, known) = literal.eval(source, &[("site_z", 3.0), ("site_a", 4.0)]);
        assert!(!known);
        for i in 0..3 {
            let (next, known) = literal.eval(source, &[("site_z", i as f64), ("site_a", 9.0)]);
            assert!(known);
            assert_eq!(word(next), word(first));
            assert_eq!(object_keys(receiver(next)).count(), 3);
            assert_eq!(get(next, "site_a"), 9.0);
            assert_eq!(get(next, "site_b"), 2.0);
            assert_eq!(get(next, "site_z"), i as f64);
        }
        assert_eq!(get(source, "site_a"), 1.0);
        assert_eq!(get(first, "site_a"), 4.0);
    }
}

/// `{ ...{ repeat_a }, z: 1, y: 2, z: 3 }`: each key keeps the position of its
/// creation (OrdinaryOwnPropertyKeys) and takes the last value.
/// Node lists `y` before `z` here, so a parity case cannot hold this order.
#[test]
fn a_repeated_key_keeps_its_first_position() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        let source = object(&[("repeat_a", 1.0)]);
        let tail = [("repeat_z", 1.0), ("repeat_y", 2.0), ("repeat_z", 3.0)];
        for evaluation in 0..3 {
            let (result, known) = literal.eval(source, &tail);
            assert_eq!(known, evaluation > 0);
            let keys = object_keys(receiver(result));
            assert_eq!(keys.count(), 3);
            for (at, name) in ["repeat_a", "repeat_z", "repeat_y"].iter().enumerate() {
                assert!(crate::string::js_string_key_matches_bytes(
                    keys.get(at as u32),
                    name.as_bytes()
                ));
            }
            assert_eq!(get(result, "repeat_z"), 3.0);
        }
    }
}

#[test]
fn a_site_keeps_several_source_layouts() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        let sources: Vec<f64> = ["poly_a", "poly_b", "poly_c", "poly_d", "poly_e"]
            .iter()
            .enumerate()
            .map(|(i, name)| object(&[(*name, i as f64)]))
            .collect();
        for &source in &sources[..WAYS] {
            assert!(!literal.eval(source, &[("poly_z", 0.0)]).1);
        }
        for (i, &source) in sources[..WAYS].iter().enumerate() {
            let (result, known) = literal.eval(source, &[("poly_z", 5.0)]);
            assert!(known, "layout {i}");
            assert_eq!(
                get(result, ["poly_a", "poly_b", "poly_c", "poly_d"][i]),
                i as f64
            );
            assert_eq!(get(result, "poly_z"), 5.0);
        }
        // So does the definition after the spread.
        let words = |memo: &Memo| {
            memo.iter()
                .filter(|way| way.load(Ordering::Relaxed) != 0)
                .count()
        };
        assert_eq!(words(&literal.memos[0]), WAYS);
        // One more layout takes the place of the oldest only.
        assert!(!literal.eval(sources[4], &[("poly_z", 0.0)]).1);
        assert!(literal.eval(sources[4], &[("poly_z", 0.0)]).1);
        assert!(literal.eval(sources[3], &[("poly_z", 0.0)]).1);
        assert!(!literal.eval(sources[0], &[("poly_z", 0.0)]).1);
    }
}

/// A lane learned from a number does not hold a pointer: the store of one
/// moves the literal to another layout and deprecates the learned one, which
/// gives no more births. The site then learns the layout that holds both.
#[test]
fn a_definition_of_another_kind_leaves_the_learned_lane() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        let source = object(&[("lane_a", 1.0)]);
        literal.eval(source, &[("lane_z", 3.0)]);
        let child = object(&[("lane_child", 1.0)]);
        for _ in 0..4 {
            let (result, _) = literal.eval(source, &[("lane_z", child)]);
            assert_eq!(get(result, "lane_z").to_bits(), child.to_bits());
            let (result, _) = literal.eval(source, &[("lane_z", 8.0)]);
            assert_eq!(get(result, "lane_z"), 8.0);
        }
        assert!(literal.eval(source, &[("lane_z", child)]).1);
        assert!(literal.eval(source, &[("lane_z", 8.0)]).1);
    }
}

/// Each lane that held another kind of value once costs one full copy: the
/// site then learns the layout the deprecated ones lead to, also when that
/// layout has a deprecated lane itself, or when it is the source's own.
#[test]
fn a_deprecated_layout_returns_to_the_learned_path() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let text = f64::from_bits(crate::JSValue::string_ptr(atom("settle_text")).bits());
        let entries = [("settle_x", 1.0), ("settle_y", 2.0)];
        let source = object(&entries);
        let literal = Literal::default();
        literal.eval(source, &entries);
        for other in [
            [("settle_x", text), ("settle_y", 2.0)],
            [("settle_x", 1.0), ("settle_y", text)],
        ] {
            assert!(literal.eval(source, &other).1);
            assert!(!literal.eval(source, &entries).1);
            for _ in 0..2 {
                let (result, born) = literal.eval(source, &entries);
                assert!(born);
                assert_eq!(get(result, "settle_x"), 1.0);
                assert_eq!(get(result, "settle_y"), 2.0);
            }
        }

        js_object_set_field_by_name(receiver(object(&entries)), atom("settle_x"), text);
        let record = shapes::shape_record_of_receiver(word(source)).unwrap();
        assert!(field_rep::has_deprecated_lane(record.rep()));
        let copy = Literal::default();
        assert!(!copy.eval(source, &[]).1);
        let (result, born) = copy.eval(source, &[]);
        assert!(born);
        assert_eq!(get(result, "settle_x"), 1.0);
        assert_eq!(get(result, "settle_y"), 2.0);
    }
}

/// A site that meets a new layout every time stops learning. It keeps what it
/// has, and a deprecated layout among that is still replaced.
#[test]
fn a_site_stops_learning_and_keeps_its_layouts() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        let copy = Literal::default();
        let sources: Vec<(String, f64)> = (0..MAX_LEARNS + 8)
            .map(|i| {
                let name = format!("bound_{i}");
                let source = object(&[(&name, i as f64)]);
                (name, source)
            })
            .collect();
        for _ in 0..2 {
            for (i, (name, source)) in sources.iter().enumerate() {
                let (result, _) = literal.eval(*source, &[("bound_z", 1.0)]);
                assert_eq!(object_keys(receiver(result)).count(), 2);
                assert_eq!(get(result, name), i as f64);
                assert_eq!(get(result, "bound_z"), 1.0);
                let (result, _) = copy.eval(*source, &[]);
                assert_eq!(word(result), word(*source));
                assert_eq!(get(result, name), i as f64);
            }
            assert_eq!(literal.learned(), MAX_LEARNS);
            assert_eq!(copy.learned(), MAX_LEARNS);
        }
        let last = sources[MAX_LEARNS as usize - 1].1;
        assert!(literal.eval(last, &[("bound_z", 2.0)]).1);
        assert!(!literal.eval(sources[0].1, &[("bound_z", 2.0)]).1);

        let child = object(&[("bound_child", 1.0)]);
        assert!(literal.eval(last, &[("bound_z", child)]).1);
        assert!(!literal.eval(last, &[("bound_z", 2.0)]).1);
        assert!(literal.eval(last, &[("bound_z", 2.0)]).1);
        assert_eq!(literal.learned(), MAX_LEARNS);
    }
}

/// A source too large for a pair, and one that is not plain, teach nothing.
#[test]
fn a_source_no_pair_can_hold_is_not_learned() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let names: Vec<String> = (0..MAX_SOURCE_KEYS + 1)
            .map(|i| format!("wide_{i}"))
            .collect();
        let entries: Vec<(&str, f64)> = names
            .iter()
            .enumerate()
            .map(|(i, name)| (name.as_str(), i as f64))
            .collect();
        let wide = object(&entries);
        let frozen = object(&[("rigid_a", 1.0)]);
        js_object_freeze(frozen);
        for (source, entries) in [(wide, &entries[..]), (frozen, &[("rigid_a", 1.0)][..])] {
            let literal = Literal::default();
            for tail in [&[("unheld_z", 5.0)][..], &[]] {
                let (result, born) = literal.eval(source, tail);
                assert!(!born);
                for &(name, value) in entries.iter().chain(tail) {
                    assert_eq!(get(result, name), value);
                }
            }
            assert_eq!(literal.learned(), 0);
        }
    }
}

/// A key that shadows an `Object.prototype` name sets the object's shadow bit,
/// which a birth on the learned layout would not.
#[test]
fn a_shadowing_key_is_not_learned() {
    let _lock = crate::gc::global_side_table_test_lock();
    let _suppress = crate::gc::GcSuppressScope::new();
    unsafe {
        let literal = Literal::default();
        let source = object(&[("shadow_a", 1.0)]);
        let (first, _) = literal.eval(source, &[("toString", 3.0)]);
        let (second, _) = literal.eval(source, &[("toString", 3.0)]);
        assert_eq!(
            (*receiver(first)).parent_class_id,
            (*receiver(second)).parent_class_id
        );
        assert_eq!(get(second, "toString"), 3.0);
    }
}
