//! The birth memo of a literal that starts with a spread: `{ ...src, k: v }`.
//!
//! The result layout is a function of the source layout and of the static keys
//! that follow the spread, so a site remembers `(source word, result word)`
//! pairs. A hit is born on the result word with the source's slots copied; the
//! definitions that follow store into slots that exist already. The unfinished
//! literal is reachable from its accumulator only, so nothing observes the
//! placeholders between the birth and those stores.
//!
//! A site stops learning after [`MAX_LEARNS`] pairs, so one that meets a new
//! layout every time costs a miss little more than the full path. It keeps the
//! pairs it has.
//!
//! A pair is one atomic word, so agents that share the site never see half of
//! one. Layout words are never reused and one that another agent minted reads
//! as absent here, so the pairs are weak: they root nothing, and a hit reads
//! the result's record through the checked lookup.
//!
//! A literal that starts with static keys has a site as well, whose only pair
//! has [`NO_SOURCE`] for its source word: `{ k: v, ...src }` is born with the
//! slots of `k`. `spread_merge_site` serves the spreads after the first part.
//!
//! The source's word stands for the facts its record had when the pair was
//! learned. A record changes in place only under an object that carries
//! `OBJ_FLAG_STABLE_TOMBSTONES`, and such an object never hits.
use std::sync::atomic::{AtomicU64, Ordering};

use super::spread::{copy_value, init_header, intern_result, ordinary_shape};
use super::*;
use crate::codegen_abi::{LayoutWord, LAYOUT_ROW_MASK, LAYOUT_TAG};
use crate::tls_hot::{hot_without_call, HotTls};

/// Pairs per site, matched by `perry-codegen`'s `ObjectSpread` lowering.
pub(super) const WAYS: usize = 4;
/// The pairs a site learns before it stops.
pub(super) const MAX_LEARNS: u64 = 32;
/// `learn` after a birth on the remembered layout.
pub(super) const BORN: u64 = 0;
/// `learn` after a full copy that teaches the site nothing.
pub(super) const NOT_LEARNED: u64 = 1;
/// The widest result a site remembers.
const MAX_SLOTS: u32 = 128;
/// The source word of a literal without a leading spread. No layout word has
/// this value: every one carries `LAYOUT_TAG`. It differs from
/// [`NOT_LEARNED`], which takes its place in `learn`.
const NO_SOURCE: u32 = 2;
/// The most source keys a pair counts.
pub(super) const MAX_SOURCE_KEYS: u32 = 63;
/// A define memo's slot lies in a lane that holds any value.
const ANY_LANE: u64 = 1 << 31;

/// The pairs, then the number learned.
pub(super) type Site = [AtomicU64; WAYS + 1];
/// The layouts one definition has met.
pub(super) type Memo = [AtomicU64; WAYS];

pub(super) fn is_plain_word(word: u32) -> bool {
    word & !LAYOUT_ROW_MASK == LAYOUT_TAG
}

/// The source's word, the row of the result's and the source's key count.
/// `None` when a word is not a plain ordinary one, whose other bits are fixed.
fn pack(source: u32, result: u32, keys: u32) -> Option<u64> {
    ((is_plain_word(source) || source == NO_SOURCE)
        && is_plain_word(result)
        && keys <= MAX_SOURCE_KEYS)
        .then(|| source as u64 | ((result & LAYOUT_ROW_MASK) as u64) << 32 | (keys as u64) << 58)
}

const NOT_PLAIN: u16 = crate::gc::OBJ_FLAG_STABLE_TOMBSTONES | crate::gc::OBJ_FLAG_HAS_DESCRIPTORS;

/// The source when its slots `0..count` are exactly the properties a spread
/// copies, in key order.
#[inline(always)]
pub(super) unsafe fn plain_source(
    source: f64,
) -> Option<(*const ObjectHeader, u32, shapes::ShapeRecordRef)> {
    let (src, word) = ordinary_shape(source)?;
    if !has_plain_flags(src) {
        return None;
    }
    let record = shapes::shape_record_of_receiver(word)?;
    is_plain(src, record).then_some((src, word, record))
}

#[inline(always)]
unsafe fn is_plain(object: *const ObjectHeader, record: shapes::ShapeRecordRef) -> bool {
    // The shadow bit belongs to the object, not to the layout a birth stamps.
    (*object).parent_class_id & overflow::SHADOW_BIT == 0
        && record.spread_same_layout()
        && record.logical_key_count() <= record.live_inline_slot_count()
}

/// The heap cell a value names. Only an object carries a plain layout word at
/// the word's place, so a caller compares that word before it trusts the cell.
#[inline(always)]
pub(super) fn heap_cell(value: f64) -> Option<*const ObjectHeader> {
    let bits = value.to_bits();
    let addr = (bits & crate::value::POINTER_MASK) as usize;
    (bits & crate::value::TAG_MASK == crate::value::POINTER_TAG
        && crate::value::addr_class::is_plausible_heap_addr(addr))
    .then_some(addr as *const ObjectHeader)
}

#[inline(always)]
pub(super) unsafe fn has_plain_flags(object: *const ObjectHeader) -> bool {
    (*crate::gc::header_from_trusted_user_ptr(object.cast()))._reserved & NOT_PLAIN == 0
}

/// The source and its pair, when the site knows the source's layout.
#[inline(always)]
unsafe fn known(source: f64, site: &Site) -> Option<(*const ObjectHeader, u64)> {
    let src = heap_cell(source)?;
    // The raw word: with its shadow bit set it equals no pair's.
    let word = (*src).parent_class_id;
    let mut pair = site[0].load(Ordering::Relaxed);
    if pair as u32 != word {
        pair = site[1..WAYS]
            .iter()
            .map(|way| way.load(Ordering::Relaxed))
            .find(|pair| *pair as u32 == word)?;
    }
    (is_plain_word(word) && has_plain_flags(src)).then_some((src, pair))
}

fn result_word(pair: u64) -> LayoutWord {
    LayoutWord(LAYOUT_TAG | ((pair >> 32) as u32 & LAYOUT_ROW_MASK))
}

/// The unfinished literal of `pair`.
#[inline(always)]
unsafe fn born_of_pair<const MARKING: bool>(
    hot: &HotTls,
    src: *const ObjectHeader,
    pair: u64,
) -> Option<f64> {
    let count = (pair >> 58) as usize;
    born::<MARKING>(hot, result_word(pair), count, |object| {
        copy_run::<MARKING>(src, count, object)
    })
}

#[inline(always)]
pub(super) fn slots(object: *const ObjectHeader) -> *const u64 {
    object.wrapping_add(1).cast()
}

#[inline(always)]
pub(super) unsafe fn copy_run<const MARKING: bool>(
    from: *const ObjectHeader,
    count: usize,
    object: *mut ObjectHeader,
) {
    for slot in 0..count {
        copy_slot::<MARKING>(object, slot, *slots(from).add(slot));
    }
}

#[inline(always)]
pub(super) unsafe fn copy_slot<const MARKING: bool>(
    object: *mut ObjectHeader,
    slot: usize,
    bits: u64,
) {
    if MARKING {
        copy_value(object, slot, bits);
    } else {
        // GC_STORE_AUDIT(INIT): a nursery newborn owes no remembered edge and
        // no cycle is marking.
        slots(object).cast_mut().add(slot).write(bits);
    }
}

/// An unfinished literal on layout `word`: `copy` fills its slots `0..copied`.
/// `None` where the full path has to allocate or to find the layout.
#[inline(always)]
pub(super) unsafe fn born<const MARKING: bool>(
    hot: &HotTls,
    word: LayoutWord,
    copied: usize,
    copy: impl FnOnce(*mut ObjectHeader),
) -> Option<f64> {
    let record = shapes::ShapeRecordRef::of_held_word(hot, word)?;
    // A generalized lane has a successor word: the full path finds it.
    if field_rep::has_deprecated_lane(record.rep()) {
        return None;
    }
    let keys = record.logical_key_count() as usize;
    let width = (record.live_inline_slot_count() as usize).max(INLINE_SLOT_FLOOR);
    let size = super::header::meta_form_alloc_bytes(width);
    let raw = if MARKING {
        crate::arena::arena_alloc_gc_no_collect(size, 8, crate::gc::GC_TYPE_OBJECT)
    } else {
        crate::arena::try_bump_idle_object(hot, size)
    };
    if raw.is_null() {
        return None;
    }
    let object = init_header(raw.cast(), word);
    if MARKING {
        shapes::log_stamped_shape_keys(word.0);
    } else {
        debug_assert!(!crate::gc::newborn_parent_needs_barrier(object as usize));
    }
    copy(object);
    // One loop for the tail keys and the slack: a loop of zeros alone becomes
    // a `bzero` call, which costs more than the few stores.
    for slot in copied..width {
        // GC_STORE_AUDIT(POINTER_FREE): zero is valid in an F64 and in an Any
        // lane; slack is undefined.
        slots(object).cast_mut().add(slot).write(if slot < keys {
            0
        } else {
            crate::value::TAG_UNDEFINED
        });
    }
    Some(crate::value::js_nanbox_pointer(object as i64))
}

crate::cteval!(pure);
/// [`super::spread::js_object_spread_fresh_leading`] for a literal site.
/// `learn` receives [`BORN`], [`NOT_LEARNED`], or the source word when the
/// caller has to report the finished literal to [`js_object_spread_site_learn`].
///
/// Every exit but the hit is a tail call, so the hit path saves no registers.
///
/// # Safety
/// `site` is the site's zero-initialized pairs, `learn` a writable word.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn js_object_spread_site(
    prefix: f64,
    source: f64,
    tail: u32,
    site: *const Site,
    learn: *mut u64,
) -> f64 {
    let Some((src, pair)) = known(source, &*site) else {
        return unknown(prefix, source, tail, site, learn);
    };
    if crate::gc::satb_marking() {
        return known_while_marking(prefix, source, tail, site, learn, pair);
    }
    match hot_without_call().and_then(|hot| born_of_pair::<false>(hot, src, pair)) {
        Some(result) => {
            // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
            learn.write(BORN);
            result
        }
        None => not_born(prefix, source, tail, site, learn, pair),
    }
}

#[cold]
#[inline(never)]
unsafe fn known_while_marking(
    prefix: f64,
    source: f64,
    tail: u32,
    site: *const Site,
    learn: *mut u64,
    pair: u64,
) -> f64 {
    let src = (source.to_bits() & crate::value::POINTER_MASK) as *const ObjectHeader;
    match born_of_pair::<true>(crate::tls_hot::hot(), src, pair) {
        Some(result) => {
            // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
            learn.write(BORN);
            result
        }
        None => not_born(prefix, source, tail, site, learn, pair),
    }
}

/// The full path for a source whose layout the site does not know. A plain
/// source that no key follows is copied on its own layout here.
#[inline(never)]
unsafe fn unknown(prefix: f64, source: f64, tail: u32, site: *const Site, learn: *mut u64) -> f64 {
    if owns_no_keys(source) {
        return literal_unknown(tail, keyless_pair(&*site), site, learn);
    }
    let learns = still_learns(&*site);
    let plain = if learns || tail == 0 {
        plain_source(source)
    } else {
        None
    };
    let report = match plain {
        Some((_, word, record)) if learns && record.logical_key_count() <= MAX_SOURCE_KEYS => {
            word as u64
        }
        _ => NOT_LEARNED,
    };
    // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
    learn.write(report);
    if let Some((src, word, record)) = plain
        && tail == 0
        && !crate::gc::satb_marking()
        && let Some(hot) = hot_without_call()
    {
        let count = record.logical_key_count() as usize;
        let copy = born::<false>(hot, LayoutWord(word), count, |object| {
            copy_run::<false>(src, count, object)
        });
        if let Some(copy) = copy {
            return copy;
        }
    }
    super::spread::js_object_spread_fresh_leading(prefix, source, tail)
}

/// The full path for a source whose `pair` gave no birth.
#[cold]
#[inline(never)]
unsafe fn not_born(
    prefix: f64,
    source: f64,
    tail: u32,
    site: *const Site,
    learn: *mut u64,
    pair: u64,
) -> f64 {
    let report = if relearns(&*site, pair) {
        pair as u32 as u64
    } else {
        NOT_LEARNED
    };
    // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
    learn.write(report);
    super::spread::js_object_spread_fresh_leading(prefix, source, tail)
}

pub(super) fn still_learns(site: &Site) -> bool {
    site[WAYS].load(Ordering::Relaxed) < MAX_LEARNS
}

/// Whether a full copy has to teach the site another result for the source of
/// `pair`. A birth that found no room leaves the pair as good as it was. A
/// deprecated result is replaced also when the site has stopped learning: a
/// layout is deprecated once, and its successor has fewer number lanes.
fn relearns(site: &Site, pair: u64) -> bool {
    match shapes::shape_record_for_word(result_word(pair)) {
        Some(record) => field_rep::has_deprecated_lane(record.rep()),
        None => still_learns(site),
    }
}

/// The start of a literal whose first part is a static key: an object of the
/// layout its static keys up to the first spread or computed key produce.
/// `count` is the number of keys the whole literal defines; `learn` as in
/// [`js_object_spread_site`].
///
/// # Safety
/// `site` is the site's zero-initialized pairs, `learn` a writable word.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn js_object_literal_site(
    count: u32,
    site: *const Site,
    learn: *mut u64,
) -> f64 {
    let pair = (*site)[0].load(Ordering::Relaxed);
    if pair == 0 || crate::gc::satb_marking() {
        return literal_unknown(count, pair, site, learn);
    }
    match hot_without_call().and_then(|hot| born_of_pair::<false>(hot, std::ptr::null(), pair)) {
        Some(result) => {
            // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
            learn.write(BORN);
            result
        }
        None => literal_unknown(count, pair, site, learn),
    }
}

/// A spread of `undefined`, `null`, a boolean or a number copies nothing and
/// runs no code (CopyDataProperties step 1, and ToObject's keyless wrappers).
pub(super) fn owns_no_keys(source: f64) -> bool {
    let value = crate::JSValue::from_bits(source.to_bits());
    value.is_undefined() || value.is_null() || value.is_bool() || value.is_number()
}

fn keyless_pair(site: &Site) -> u64 {
    site[..WAYS]
        .iter()
        .map(|way| way.load(Ordering::Relaxed))
        .find(|pair| *pair as u32 == NO_SOURCE)
        .unwrap_or(0)
}

#[cold]
#[inline(never)]
unsafe fn literal_unknown(count: u32, pair: u64, site: *const Site, learn: *mut u64) -> f64 {
    let born = (pair != 0)
        .then(|| born_of_pair::<true>(crate::tls_hot::hot(), std::ptr::null(), pair))
        .flatten();
    let report = if born.is_some() {
        BORN
    } else if pair == 0 && still_learns(&*site) || pair != 0 && relearns(&*site, pair) {
        NO_SOURCE as u64
    } else {
        NOT_LEARNED
    };
    // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
    learn.write(report);
    born.unwrap_or_else(|| crate::value::js_nanbox_pointer(js_object_alloc_plain(count) as i64))
}

crate::cteval!(pure);
/// Remember the layout of `result`, the literal a source of layout word
/// `source` produced: its spread and the static definitions after it are done.
///
/// # Safety
/// `site` is the site's pairs.
#[cold]
#[inline(never)]
#[unsafe(no_mangle)]
pub unsafe extern "C" fn js_object_spread_site_learn(result: f64, source: u64, site: *const Site) {
    let site = &*site;
    let same_source = |pair: u64| pair as u32 == source as u32;
    let old = site[..WAYS]
        .iter()
        .find(|way| same_source(way.load(Ordering::Relaxed)));
    let pair = pair_of(result, source as u32);
    let replaces_deprecated = pair.is_some()
        && old.is_some_and(|way| {
            shapes::shape_record_for_word(result_word(way.load(Ordering::Relaxed))).is_some()
        });
    if !replaces_deprecated {
        site[WAYS].fetch_add(1, Ordering::Relaxed);
    }
    match (pair, old) {
        (Some(pair), _) => remember(site, pair, same_source),
        // GC_STORE_AUDIT(POINTER_FREE): no layout word.
        (None, Some(way)) => way.store(0, Ordering::Release),
        (None, None) => {}
    }
}

unsafe fn pair_of(result: f64, source: u32) -> Option<u64> {
    let (word, to) = finished(result)?;
    if source == NO_SOURCE {
        let result = accepting_layout(word, to, |slot| takes_number(to.lane(slot)));
        return pack(source, result, 0);
    }
    let from = shapes::shape_record_for_word(LayoutWord(source))?;
    let count = from.logical_key_count();
    if source == word && !field_rep::has_deprecated_lane(from.rep()) {
        return pack(source, word, count);
    }
    let same_keys = count <= to.logical_key_count()
        && copyable(from)
        && is_positional(to)
        && (0..count).all(|slot| same_key(key(from, slot), key(to, slot)));
    if !same_keys {
        return None;
    }
    let result = accepting_layout(word, to, |slot| {
        let lane = to.lane(slot);
        if slot < count {
            takes_lane(lane, from, slot)
        } else {
            takes_number(lane)
        }
    });
    pack(source, result, count)
}

/// Put `entry` first, in the place of the one it replaces or of the oldest.
pub(super) fn remember(ways: &[AtomicU64], entry: u64, replaces: impl Fn(u64) -> bool) {
    let way = ways[..WAYS]
        .iter()
        .position(|way| replaces(way.load(Ordering::Acquire)))
        .unwrap_or(WAYS - 1);
    for at in (1..=way).rev() {
        // GC_STORE_AUDIT(POINTER_FREE): layout words or an immortal native entry.
        ways[at].store(ways[at - 1].load(Ordering::Acquire), Ordering::Release);
    }
    // GC_STORE_AUDIT(POINTER_FREE): layout words or an immortal native entry.
    ways[0].store(entry, Ordering::Release);
}

/// The layout of a finished literal a site can give birth to.
pub(super) unsafe fn finished(result: f64) -> Option<(u32, shapes::ShapeRecordRef)> {
    let (object, word, record) = plain_source(result)?;
    ((*object).class_id == 0 && record.live_inline_slot_count() <= MAX_SLOTS)
        .then_some((word, record))
}

/// `word`, or the layout of the same keys whose lanes hold any value where
/// `accepts` refuses a slot: a constant function's lane admits no other
/// closure, and the site's next evaluation makes one. A deprecated lane
/// accepts nothing here, and the layout found may have one of its own.
pub(super) unsafe fn accepting_layout(
    word: u32,
    record: shapes::ShapeRecordRef,
    accepts: impl Fn(u32) -> bool,
) -> u32 {
    let count = record.logical_key_count();
    if (0..count).all(&accepts) {
        return word;
    }
    let rep = (0..count.min(field_rep::REP_SLOTS))
        .filter(|&slot| record.lane(slot) == field_rep::REP_F64 && accepts(slot))
        .fold(field_rep::REP_ANY, |rep, slot| {
            field_rep::with_slot_rep(rep, slot, field_rep::REP_F64)
        });
    let _suppress = crate::gc::GcSuppressScope::new();
    let _census = crate::snap_census::first_use();
    let accepting = intern_result(
        record.keys_view(),
        rep,
        record.live_inline_slot_count() - count,
    );
    field_rep_store::normalized_shape(LayoutWord(accepting)).0
}

pub(super) fn takes_number(lane: u64) -> bool {
    lane == field_rep::REP_ANY || lane == field_rep::REP_F64
}

/// Whether the bits of `from`'s `slot` are valid in a lane of kind `lane`.
pub(super) fn takes_lane(lane: u64, from: shapes::ShapeRecordRef, slot: u32) -> bool {
    let source = from.lane(slot);
    lane == field_rep::REP_ANY
        || lane == field_rep::REP_F64
            && (source == field_rep::REP_F64 || source == field_rep::REP_F64_DEPRECATED)
}

pub(super) unsafe fn is_positional(record: shapes::ShapeRecordRef) -> bool {
    !key_attrs::keys_have_slots(
        record.keys() as usize as *const ArrayHeader,
        record.logical_key_count(),
    )
}

/// Whether slot `i` holds key `i`'s value as a lane of any value would. An
/// integer lane does not: its bits are no JavaScript value.
pub(super) unsafe fn copyable(record: shapes::ShapeRecordRef) -> bool {
    is_positional(record)
        && (0..record.logical_key_count())
            .all(|slot| record.lane(slot) != field_rep::REP_SPECIAL || record.lane_is_constfn(slot))
}

/// Key `position` of a record that has more keys than that.
pub(super) unsafe fn key(record: shapes::ShapeRecordRef, position: u32) -> u64 {
    *crate::array::array_elements_ptr(record.keys() as usize as *const ArrayHeader)
        .add(position as usize)
}

pub(super) unsafe fn same_key(a: u64, b: u64) -> bool {
    let mut scratch = [0; crate::value::SHORT_STRING_MAX_LEN];
    a == b
        || crate::string::js_string_key_bytes(crate::JSValue::from_bits(a), &mut scratch)
            .is_some_and(|bytes| {
                crate::string::js_string_key_matches_bytes(crate::JSValue::from_bits(b), bytes)
            })
}

crate::cteval!(pure);
/// [`js_object_literal_define`] on the unfinished literal of a spread site.
/// `memo` is the definition's own words, each a layout word above the byte
/// offset `key`'s slot has in it. Compiled code stores through them into a
/// literal no collection has tenured. `learn` is the word the literal's spread
/// wrote: only a birth on a remembered layout has the slots of later keys.
///
/// # Safety
/// `literal` is the site's accumulator, `memo` zero-initialized words.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn js_object_spread_site_define(
    literal: f64,
    key: f64,
    value: f64,
    memo: *const Memo,
    learn: *const u64,
) -> f64 {
    if *learn != BORN {
        return js_object_literal_define(literal, key, value);
    }
    let object = (literal.to_bits() & crate::value::POINTER_MASK) as *mut ObjectHeader;
    let word = (*object).shape_word();
    let memo = &*memo;
    let known = memo
        .iter()
        .map(|way| way.load(Ordering::Relaxed))
        .find(|known| *known != 0 && (known >> 32) as u32 == word);
    let known = match known {
        Some(known) => known,
        None => {
            let Some(found) = own_slot(literal, word, key) else {
                return js_object_literal_define(literal, key, value);
            };
            remember(memo, found, |_| false);
            found
        }
    };
    let offset = (known as u32 & !(ANY_LANE as u32)) as usize;
    let slot = (offset - std::mem::size_of::<ObjectHeader>()) / std::mem::size_of::<u64>();
    let bits = value.to_bits();
    if bits & 0x7ff0_0000_0000_0000 == 0x7ff0_0000_0000_0000
        && (known & ANY_LANE == 0 || bits == crate::value::POINTER_TAG)
    {
        return js_object_literal_define(literal, key, value);
    }
    copy_value(object, slot, bits);
    value
}

/// The memo of `key` in the literal's layout, when it is there already.
#[inline(never)]
unsafe fn own_slot(literal: f64, word: u32, key: f64) -> Option<u64> {
    let (_, _, record) = plain_source(literal)?;
    let slot = record.plain_own_identity_slot(key.to_bits())?;
    let any = match record.lane(slot) {
        field_rep::REP_SPECIAL => return None,
        field_rep::REP_ANY => ANY_LANE,
        _ => 0,
    };
    Some((word as u64) << 32 | any | super::header::meta_form_slot_off(slot) as u64)
}

#[cfg(test)]
#[path = "spread_site_tests.rs"]
mod tests;
