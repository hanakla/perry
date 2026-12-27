//! A growth that collects can move its source out of the nursery, and then no
//! minor frees the retired store: its pages must go back at once.
use super::*;
use crate::array::forwarding_tests::{old_array, retired_pages};
use crate::array::{js_array_alloc, js_array_get_f64, js_array_grow, js_array_push_f64};

#[test]
fn a_growth_that_moves_its_source_returns_the_pages_of_the_retired_store() {
    const CAPACITY: u32 = 4096;
    let _guard = CopyingNurseryTestGuard::new(1);
    let _pacing = crate::gc::policy::force_alloc_point_minor_pacing();
    let _scan = ConservativeScanDisabledGuard::new();
    let triggers = GcTriggerThresholdTestGuard::suppress_automatic_triggers();
    register_runtime_handle_root_scanner_for_tests();
    let mut source = js_array_alloc(CAPACITY);
    for i in 0..CAPACITY {
        source = js_array_push_f64(source, f64::from(i));
    }
    js_shadow_slot_set(0, ptr_bits(source as usize));
    // Neither the nursery nor the old space has room for the grown store, and
    // the old space collects before it opens a block for it.
    let words = crate::arena::BLOCK_SIZE / std::mem::size_of::<u64>();
    old_array(words as u32 - 64);
    force_next_general_arena_alloc_slow();
    triggers.make_arena_trigger_due();
    let grown = js_array_grow(source, CAPACITY + 1);
    let moved = (js_shadow_slot_get(0) & POINTER_MASK) as *mut crate::array::ArrayHeader;
    assert!(crate::arena::pointer_in_old_gen(grown as usize));
    assert_ne!(moved, source, "the source must move inside the growth");
    assert_ne!(moved, grown, "the root still names the retired store");
    let resident = retired_pages(moved, CAPACITY);
    assert!(resident.iter().all(|resident| !resident));
    assert_eq!(
        js_array_get_f64(grown, CAPACITY - 1),
        f64::from(CAPACITY - 1)
    );
}
