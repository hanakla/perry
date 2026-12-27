//! The birth memo of a spread after the first part of a literal:
//! `{ k: v, ...src }`, `{ ...a, ...b }`.
//!
//! The unfinished literal and the source are both read-only inputs: the
//! result is a new object, as on the full path. Its layout, and the slot each
//! source key lands in, are a function of the two layouts and of the static
//! keys that follow. An entry holds that function for one pair of layouts; it
//! is immutable and never freed, so a reader needs no lock. A site stops
//! learning after `spread_site::MAX_LEARNS` tries, which bounds what it leaks. An entry
//! in the place of one whose layout is deprecated does not count: a layout is
//! deprecated once, and its successor has fewer number lanes.
//!
//! The layout words are weak for the reasons `spread_site` gives.
use std::sync::atomic::{AtomicU64, Ordering};

use super::spread_site::{
    accepting_layout, born, copy_run, copy_slot, copyable, finished, has_plain_flags, heap_cell,
    is_plain_word, is_positional, key, owns_no_keys, plain_source, remember, same_key, slots,
    still_learns, takes_lane, takes_number, Site, BORN, MAX_SOURCE_KEYS, NOT_LEARNED, WAYS,
};
use super::*;
use crate::codegen_abi::LayoutWord;
use crate::tls_hot::{hot_without_call, HotTls};

/// Entry addresses, then the number of tries to learn one.
type MergeSite = Site;

struct Merge {
    literal: u32,
    source: u32,
    result: u32,
    literal_keys: u32,
    source_keys: u32,
    /// The slots the two copies fill: `0..filled`.
    filled: u32,
    /// The result slot of each source key. A key the literal has already
    /// keeps its position and takes the source's value.
    targets: [u8; MAX_SOURCE_KEYS as usize],
}

impl Merge {
    unsafe fn of(literal: u32, source: u32, word: u32, to: shapes::ShapeRecordRef) -> Option<Self> {
        let first = shapes::shape_record_for_word(LayoutWord(literal))?;
        let second = shapes::shape_record_for_word(LayoutWord(source))?;
        let (literal_keys, source_keys) = (first.logical_key_count(), second.logical_key_count());
        let total = to.logical_key_count();
        if source_keys > MAX_SOURCE_KEYS
            || literal_keys > total
            || !copyable(first)
            || !copyable(second)
            || !is_positional(to)
            || !(0..literal_keys).all(|slot| same_key(key(first, slot), key(to, slot)))
        {
            return None;
        }
        let mut accepts: Vec<bool> = (0..total)
            .map(|slot| {
                let lane = to.lane(slot);
                if slot < literal_keys {
                    takes_lane(lane, first, slot)
                } else {
                    takes_number(lane)
                }
            })
            .collect();
        let mut targets = [0; MAX_SOURCE_KEYS as usize];
        let mut filled = literal_keys;
        for at in 0..source_keys {
            let name = key(second, at);
            let slot = (0..total).find(|&slot| same_key(name, key(to, slot)))?;
            if slot >= literal_keys {
                if slot != filled {
                    return None;
                }
                filled += 1;
            }
            accepts[slot as usize] &= takes_lane(to.lane(slot), second, at);
            targets[at as usize] = slot as u8;
        }
        let result = accepting_layout(word, to, |slot| accepts[slot as usize]);
        is_plain_word(result).then_some(Self {
            literal,
            source,
            result,
            literal_keys,
            source_keys,
            filled,
            targets,
        })
    }

    #[inline(always)]
    unsafe fn born<const MARKING: bool>(
        &self,
        hot: &HotTls,
        literal: *const ObjectHeader,
        source: *const ObjectHeader,
    ) -> Option<f64> {
        born::<MARKING>(
            hot,
            LayoutWord(self.result),
            self.filled as usize,
            |object| {
                copy_run::<MARKING>(literal, self.literal_keys as usize, object);
                for at in 0..self.source_keys as usize {
                    let slot = *self.targets.as_ptr().add(at) as usize;
                    copy_slot::<MARKING>(object, slot, *slots(source).add(at));
                }
            },
        )
    }
}

type Known<'a> = (&'a Merge, *const ObjectHeader, *const ObjectHeader);

#[inline(always)]
unsafe fn known<'a>(literal: f64, source: f64, site: &'a MergeSite) -> Option<Known<'a>> {
    let (first, second) = (heap_cell(literal)?, heap_cell(source)?);
    let (literal, source) = ((*first).parent_class_id, (*second).parent_class_id);
    for way in &site[..WAYS] {
        let entry = (way.load(Ordering::Acquire) as usize as *const Merge).as_ref()?;
        if entry.literal == literal && entry.source == source {
            return (has_plain_flags(first) && has_plain_flags(second))
                .then_some((entry, first, second));
        }
    }
    None
}

/// [`super::spread::js_object_spread_fresh`] for a literal site. `learn`
/// receives [`BORN`], [`NOT_LEARNED`], or both layout words when the caller has
/// to report the finished literal to [`js_object_spread_merge_site_learn`].
///
/// # Safety
/// `site` is the site's zero-initialized words, `learn` a writable word.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn js_object_spread_merge_site(
    literal: f64,
    source: f64,
    tail: u32,
    site: *const MergeSite,
    learn: *mut u64,
) -> f64 {
    let Some((entry, first, second)) = known(literal, source, &*site) else {
        return unknown(literal, source, tail, site, learn);
    };
    if crate::gc::satb_marking() {
        return known_while_marking(literal, source, tail, learn, entry);
    }
    match hot_without_call().and_then(|hot| entry.born::<false>(hot, first, second)) {
        Some(result) => {
            // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
            learn.write(BORN);
            result
        }
        None => not_born(literal, source, tail, learn, entry),
    }
}

#[cold]
#[inline(never)]
unsafe fn known_while_marking(
    literal: f64,
    source: f64,
    tail: u32,
    learn: *mut u64,
    entry: &Merge,
) -> f64 {
    let born = heap_cell(literal)
        .zip(heap_cell(source))
        .and_then(|(first, second)| entry.born::<true>(crate::tls_hot::hot(), first, second));
    match born {
        Some(result) => {
            // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
            learn.write(BORN);
            result
        }
        None => not_born(literal, source, tail, learn, entry),
    }
}

/// The full path for a known pair whose entry gave no birth:
/// [`js_object_spread_merge_site_learn`] decides whether to replace the entry.
#[cold]
#[inline(never)]
unsafe fn not_born(literal: f64, source: f64, tail: u32, learn: *mut u64, entry: &Merge) -> f64 {
    // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
    learn.write(entry.literal as u64 | (entry.source as u64) << 32);
    super::spread::js_object_spread_fresh(literal, source, tail)
}

/// The full path for a pair the site does not know.
#[inline(never)]
unsafe fn unknown(
    literal: f64,
    source: f64,
    tail: u32,
    site: *const MergeSite,
    learn: *mut u64,
) -> f64 {
    if owns_no_keys(source) {
        // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
        learn.write(BORN);
        return literal;
    }
    let plain = if still_learns(&*site) {
        plain_source(literal).zip(plain_source(source))
    } else {
        None
    };
    let report = plain.map_or(NOT_LEARNED, |((_, first, _), (_, second, _))| {
        first as u64 | (second as u64) << 32
    });
    // GC_STORE_AUDIT(STACK): an integer in the caller's frame.
    learn.write(report);
    super::spread::js_object_spread_fresh(literal, source, tail)
}

/// Remember the layout of `result`, the literal that a spread of layouts
/// `words` and the static definitions after it produced.
///
/// # Safety
/// `site` is the site's words.
#[cold]
#[inline(never)]
#[unsafe(no_mangle)]
pub unsafe extern "C" fn js_object_spread_merge_site_learn(
    result: f64,
    words: u64,
    site: *const MergeSite,
) {
    let site = &*site;
    let (literal, source) = (words as u32, (words >> 32) as u32);
    let same_pair = |entry: u64| {
        (entry as usize as *const Merge)
            .as_ref()
            .filter(|known| known.literal == literal && known.source == source)
    };
    let deprecated = site[..WAYS]
        .iter()
        .find_map(|way| same_pair(way.load(Ordering::Acquire)))
        .and_then(|known| shapes::shape_record_for_word(LayoutWord(known.result)))
        .map(|result| field_rep::has_deprecated_lane(result.rep()));
    // A birth that found no room reports a pair whose entry is still good.
    if deprecated == Some(false) || deprecated.is_none() && !still_learns(site) {
        return;
    }
    if deprecated.is_none() {
        site[WAYS].fetch_add(1, Ordering::Relaxed);
    }
    let Some(entry) = finished(result).and_then(|(word, to)| Merge::of(literal, source, word, to))
    else {
        return;
    };
    let entry = Box::into_raw(Box::new(entry)) as usize as u64;
    remember(site, entry, |known| same_pair(known).is_some());
}

#[cfg(test)]
#[path = "spread_merge_site_tests.rs"]
mod tests;
