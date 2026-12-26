//! An array pattern whose source is a `Set`.
use super::*;
use crate::object::map_set_subclass::{plain_collection_default_iteration, CollectionBacking};

/// The Set that `value` is, if iterating it is the intrinsic walk.
unsafe fn intrinsic_set(value: f64) -> Option<*const SetHeader> {
    let header = crate::value::addr_class::pointer_value_header(value.to_bits())?;
    if header.obj_type != crate::gc::GC_TYPE_SET
        || header.gc_flags & crate::gc::GC_FLAG_FORWARDED != 0
    {
        return None;
    }
    let set = crate::value::js_nanbox_get_pointer(value) as *mut SetHeader;
    // Own properties and another prototype are kept in the metadata record.
    if (*crate::object::cell_meta::set_cell_meta_slot(set)).is_null() {
        return Some(set);
    }
    match plain_collection_default_iteration(value) {
        Some(CollectionBacking::Set(set)) => Some(set),
        _ => None,
    }
}

/// [`crate::array::js_iterable_pattern_elements`] for a `Set` with the
/// intrinsic `@@iterator`; `false` for every other value.
pub(crate) unsafe fn write_set_pattern_elements(value: f64, count: usize, out: *mut f64) -> bool {
    let Some(set) = intrinsic_set(value) else {
        return false;
    };
    let (elements, used) = (elements_ptr(set), (*set).used as usize);
    let mut next = (*set).first_live as usize;
    for position in 0..count {
        let mut element = f64::from_bits(crate::value::TAG_UNDEFINED);
        while next < used {
            let slot = ptr::read(elements.add(next));
            next += 1;
            if slot.to_bits() != SET_HOLE_VALUE_BITS {
                element = slot;
                break;
            }
        }
        // GC_STORE_AUDIT(STACK): the caller loads the slot before any collection.
        *out.add(position) = element;
    }
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    unsafe fn read(value: f64) -> Option<[f64; 3]> {
        let mut out = [-1.0; 3];
        write_set_pattern_elements(value, 3, out.as_mut_ptr()).then_some(out)
    }

    #[test]
    fn a_pattern_skips_deleted_elements_and_pads_with_undefined() {
        let _stable = crate::gc::GcSuppressScope::new();
        let undefined = crate::value::TAG_UNDEFINED;
        let bits = |value| unsafe { read(value) }.map(|out| out.map(f64::to_bits));
        let set = js_set_alloc(8);
        let value = crate::value::js_nanbox_pointer(set as i64);
        assert_eq!(bits(value), Some([undefined; 3]));
        for element in 1..=5 {
            js_set_add(set, element as f64);
        }
        js_set_delete(set, 1.0);
        js_set_delete(set, 3.0);
        assert_eq!(bits(value), Some([2.0, 4.0, 5.0].map(f64::to_bits)));
        js_set_delete(set, 5.0);
        let short = [2.0f64.to_bits(), 4.0f64.to_bits(), undefined];
        assert_eq!(bits(value), Some(short));
    }

    #[test]
    fn a_pattern_declines_every_other_iterable() {
        let _stable = crate::gc::GcSuppressScope::new();
        let map = crate::value::js_nanbox_pointer(crate::map::js_map_alloc(4) as i64);
        let array = crate::value::js_nanbox_pointer(crate::array::js_array_alloc(4) as i64);
        let moved = crate::value::js_nanbox_pointer(js_set_alloc(4) as i64);
        let parent = crate::value::js_nanbox_pointer(crate::object::js_object_alloc(0, 0) as i64);
        crate::object::js_object_set_prototype_of(moved, parent);
        for value in [map, array, moved, 3.0] {
            assert!(unsafe { read(value) }.is_none());
        }
        // An own property that is not `@@iterator` changes nothing.
        let named = js_set_alloc(4);
        js_set_add(named, 1.0);
        crate::object::js_object_set_field_by_name(
            named.cast(),
            crate::string::intern_ascii_literal(b"extra"),
            1.0,
        );
        let named = crate::value::js_nanbox_pointer(named as i64);
        assert_eq!(unsafe { read(named) }.unwrap()[0], 1.0);
    }
}
