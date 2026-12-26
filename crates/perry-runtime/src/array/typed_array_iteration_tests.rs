//! When the elements of a typed array may be copied in place of its iteration.
use super::iterator::typed_array_iterates_as_born;
use crate::object::{js_object_alloc, js_object_set_prototype_of};
use crate::symbol::js_object_set_symbol_property;
use crate::typedarray::{js_typed_array_new_empty, KIND_FLOAT32};

/// The compiler's facts for a program that writes no `@@iterator` on an array.
struct NoArrayIterationWrites(u32);

impl NoArrayIterationWrites {
    fn new() -> Self {
        let saved = super::array_iteration_facts();
        super::perry_array_iteration_init(0);
        Self(saved)
    }
}

impl Drop for NoArrayIterationWrites {
    fn drop(&mut self) {
        super::perry_array_iteration_init(self.0);
    }
}

fn boxed(addr: usize) -> f64 {
    crate::value::js_nanbox_pointer(addr as i64)
}

/// A property bag alone does not end the copy: a read of `.buffer` makes one,
/// and an instance of a subclass has its prototype there. An `@@iterator` of
/// the cell or of a prototype before the builtin one does.
#[test]
fn only_an_iterator_before_the_builtin_prototype_ends_the_copy() {
    let _lock = crate::gc::global_side_table_test_lock();
    std::thread::Builder::new()
        .stack_size(16 << 20)
        .spawn(check_what_ends_the_copy)
        .unwrap()
        .join()
        .unwrap();
}

fn check_what_ends_the_copy() {
    crate::object::js_get_global_this();
    let _facts = NoArrayIterationWrites::new();
    let _no_gc = crate::gc::GcSuppressScope::new();
    let bytes = || crate::buffer::js_uint8array_alloc(3) as usize;
    let floats = || js_typed_array_new_empty(KIND_FLOAT32 as i32, 3) as usize;
    for make in [&bytes as &dyn Fn() -> usize, &floats] {
        unsafe {
            let named = make();
            assert!(typed_array_iterates_as_born(named));
            crate::buffer::store::bag_set(named, "label", 1.0, false);
            assert!(!crate::buffer::store::bag(named).is_null());
            assert!(typed_array_iterates_as_born(named));

            let iterator = boxed(crate::symbol::well_known_symbol("iterator") as usize);
            let own = make();
            js_object_set_symbol_property(boxed(own), iterator, 1.0);
            assert!(!typed_array_iterates_as_born(own));

            let builtin = crate::object::js_object_get_prototype_of(boxed(named));
            let proto = || boxed(js_object_alloc(0, 0) as usize);
            let derived = proto();
            js_object_set_prototype_of(derived, builtin);
            let instance = make();
            js_object_set_prototype_of(boxed(instance), derived);
            assert!(typed_array_iterates_as_born(instance));
            js_object_set_symbol_property(derived, iterator, 1.0);
            assert!(!typed_array_iterates_as_born(instance));

            // `@@iterator` is not found at all here, and iteration throws.
            let foreign = make();
            js_object_set_prototype_of(boxed(foreign), proto());
            assert!(!typed_array_iterates_as_born(foreign));
        }
    }
}
