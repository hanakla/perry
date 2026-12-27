use super::{new_extras, ShapeRecord};
use crate::codegen_abi::LayoutWord;

pub(in crate::object) type ShapeExtras =
    perry_abi::shape_record::PerryShapeExtrasV1<Option<Box<ShapeSteps>>>;

/// The outgoing steps of one shape (`ShapeExtras::steps`).
#[derive(Debug, Default)]
#[repr(C)]
pub(in crate::object) struct ShapeSteps {
    /// The spread edges: the layouts that copies of this shape's keys in an
    /// object literal are born on. The emitted copy reads them
    /// (`perry-codegen`'s `expr::object_spread`), so they come first.
    pub(in crate::object) spreads: SpreadEdges,
    /// Weak delete edges (DYNP2 step 6): entry `p` is the ShapeId of this
    /// shape without key position `p` (`shapes_delete_step`), written by the
    /// first named delete of that key from this shape. Empty until then;
    /// one entry per key. Never identity, a GC carrier or image state: a use
    /// checks the word is present (checked read: a reused row differs in its
    /// generation) and re-mints if not.
    pub(in crate::object) delete: Box<[std::sync::atomic::AtomicU32]>,
    /// Weak fill-last edges: entry `p` is the ShapeId of this shape's key
    /// list with optional key position `p` moved last, every key at its own
    /// storage slot (`shapes_fill_last`), written by the first out-of-order
    /// fill of that key from this shape. Same rules as `delete`.
    pub(in crate::object) fill_last: Box<[std::sync::atomic::AtomicU32]>,
    /// The key-add edges S --key--> T (`key_add_edge`): structure, no heap
    /// pointer, released with the record.
    pub(in crate::object) key_adds: super::key_add_edge::KeyAddEdges,
}

/// The static keys of a literal that belong to one spread of it, named by
/// their constant in the program: `packed` is the address of their bytes, each
/// name ended by a zero byte, the keys before the spread first.
#[repr(C)]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct SpreadKeys {
    pub(crate) packed: usize,
    /// How many further keys the literal defines (bits 0-15), the keys before
    /// (16-23) and after the spread (24-31), the bytes at `packed` (32-47) and
    /// bits of a hash of them (48-63).
    pub(crate) counts: u64,
}

impl SpreadKeys {
    /// No key of its own, and `room` keys to come.
    pub(crate) fn room_for(room: u32) -> Self {
        SpreadKeys {
            packed: 0,
            counts: u64::from(room.min(u32::from(u16::MAX))),
        }
    }

    /// The keys before the spread alone, with room for the others.
    pub(crate) fn only_before(self) -> Self {
        let room = u64::from((self.after() + self.room()).min(u32::from(u16::MAX)));
        SpreadKeys {
            counts: self.counts & !0xff00_ffff | room,
            ..self
        }
    }

    #[inline]
    pub(crate) fn room(self) -> u32 {
        self.counts as u32 & 0xffff
    }

    #[inline]
    pub(crate) fn before(self) -> u32 {
        (self.counts >> 16) as u32 & 0xff
    }

    #[inline]
    pub(crate) fn after(self) -> u32 {
        (self.counts >> 24) as u32 & 0xff
    }

    /// The names, those before the spread first.
    ///
    /// # Safety
    /// `packed` is the program's constant.
    pub(crate) unsafe fn names(self) -> Vec<&'static [u8]> {
        if self.packed == 0 {
            return Vec::new();
        }
        let len = (self.counts >> 32) as usize & 0xffff;
        crate::object::packed_key_names(std::slice::from_raw_parts(self.packed as *const u8, len))
    }
}

/// What the layout of `{ prefix, ...source, keys }` depends on besides the
/// source's shape.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct SpreadStep {
    /// The layout of the object the literal is so far, 0 when it is not born.
    pub(crate) prefix: u32,
    pub(crate) keys: SpreadKeys,
    /// Bit `i`: the source lacks key `i` of its shape.
    pub(crate) absent: u64,
}

/// Where a spread step leads.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct SpreadTarget {
    pub(crate) layout: LayoutWord,
    /// The slot of the source's first key when the others follow it in order,
    /// `u32::MAX` when the keys have to be found by name.
    pub(crate) base: u32,
    /// Byte `i`: the slot of the `i`th key after the spread, 255 for none.
    pub(crate) after: u64,
    /// Byte `i`: the slot of the source's `i`th key, when `base` is none.
    pub(crate) map: u64,
    pub(crate) copy: SpreadCopy,
}

/// What the emitted copy needs besides the slots. All zero: it leaves this step
/// to the runtime.
#[repr(C)]
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub(crate) struct SpreadCopy {
    /// How many of the source's slots are copied. The top bit: a source lacks
    /// a key where its slot holds the hole, and then it takes another step.
    pub(crate) count: u8,
    /// The slot of the first, 255 when `map` has the slot of each.
    pub(crate) base: u8,
    /// The slots of the result.
    pub(crate) width: u8,
    /// How many of the slots come from the prefix.
    pub(crate) prefix: u8,
}

/// One spread edge, or an empty row (no target). The emitted copy reads the
/// offsets asserted below.
#[repr(C, align(64))]
#[derive(Clone, Copy, Debug)]
pub(in crate::object) struct SpreadRow {
    keys: SpreadKeys,
    prefix: u32,
    target: LayoutWord,
    absent: u64,
    after: u64,
    map: u64,
    copy: SpreadCopy,
    base: u32,
}

#[cfg(target_pointer_width = "64")]
const _: () = {
    use std::mem::{offset_of, size_of};
    assert!(offset_of!(ShapeSteps, spreads) == 0);
    assert!(offset_of!(SpreadEdges, rows) == 0 && offset_of!(SpreadEdges, owner) == 16);
    assert!(size_of::<SpreadRow>() == 64);
    assert!(offset_of!(SpreadKeys, packed) == 0 && offset_of!(SpreadKeys, counts) == 8);
    assert!(offset_of!(SpreadRow, prefix) == 16 && offset_of!(SpreadRow, target) == 20);
    assert!(offset_of!(SpreadRow, absent) == 24 && offset_of!(SpreadRow, after) == 32);
    assert!(offset_of!(SpreadRow, map) == 40 && offset_of!(SpreadRow, copy) == 48);
};

impl SpreadRow {
    const EMPTY: SpreadRow = SpreadRow {
        keys: SpreadKeys {
            packed: 0,
            counts: 0,
        },
        prefix: 0,
        target: LayoutWord(0),
        absent: 0,
        after: 0,
        map: 0,
        copy: SpreadCopy {
            count: 0,
            base: 0,
            width: 0,
            prefix: 0,
        },
        base: 0,
    };

    fn step(&self) -> SpreadStep {
        SpreadStep {
            prefix: self.prefix,
            keys: self.keys,
            absent: self.absent,
        }
    }
}

/// The spread edges of one shape, an open-addressed table: a step's row is the
/// first from [`SpreadStep::hash`] on that names it, before any empty row. A
/// step names a place in the program, the layout of a live prefix, and the
/// optional keys a source lacks. The prune after a full trace drops the steps
/// that no live object can take.
#[derive(Debug, Default)]
#[repr(C)]
pub(in crate::object) struct SpreadEdges {
    /// None, or a power of two that is at least a third more than are used.
    rows: perry_abi::shape_record::ShapeSlice<SpreadRow>,
    /// The layout word of the shape the steps leave from. An extension that
    /// moves to another record (a rekey keeps the box) does not carry them.
    pub(in crate::object) owner: u32,
    used: u32,
}

impl SpreadStep {
    /// The emitted copy computes the same.
    #[inline]
    fn hash(&self) -> usize {
        let word = self.keys.counts ^ u64::from(self.prefix) ^ self.absent;
        (word.wrapping_mul(perry_abi::SPREAD_STEP_HASH) >> 48) as usize
    }
}

impl SpreadEdges {
    #[inline]
    pub(in crate::object) fn get(&self, step: SpreadStep) -> Option<SpreadTarget> {
        let rows = &*self.rows;
        let mut at = step.hash();
        loop {
            let row = rows.get(at & rows.len().wrapping_sub(1))?;
            if row.target.0 == 0 {
                return None;
            }
            if row.step() == step {
                return Some(SpreadTarget {
                    layout: row.target,
                    base: row.base,
                    after: row.after,
                    map: row.map,
                    copy: row.copy,
                });
            }
            at += 1;
        }
    }

    /// Every step and its target.
    pub(in crate::object) fn iter(&self) -> impl Iterator<Item = (SpreadStep, LayoutWord)> + '_ {
        let used = self.rows.iter().filter(|row| row.target.0 != 0);
        used.map(|row| (row.step(), row.target))
    }

    pub(in crate::object) fn insert(&mut self, step: SpreadStep, target: SpreadTarget) {
        let known = self.get(step).is_some();
        if !known && (self.used as usize + 1) * 4 > self.rows.len() * 3 {
            self.rebuild((self.rows.len() * 2).max(2), |_, _| true);
        }
        self.used += u32::from(!known);
        self.put(SpreadRow {
            keys: step.keys,
            prefix: step.prefix,
            target: target.layout,
            absent: step.absent,
            after: target.after,
            map: target.map,
            copy: target.copy,
            base: target.base,
        });
    }

    fn put(&mut self, new: SpreadRow) {
        let mask = self.rows.len() - 1;
        let mut at = new.step().hash() & mask;
        while self.rows[at].target.0 != 0 && self.rows[at].step() != new.step() {
            at = (at + 1) & mask;
        }
        self.rows[at] = new;
    }

    fn rebuild(&mut self, len: usize, keep: impl Fn(SpreadStep, LayoutWord) -> bool) {
        let rows = vec![SpreadRow::EMPTY; len].into_boxed_slice().into();
        let old = std::mem::replace(&mut self.rows, rows);
        self.used = 0;
        for row in old.iter().filter(|row| row.target.0 != 0) {
            if keep(row.step(), row.target) {
                self.put(*row);
                self.used += 1;
            }
        }
    }

    /// Drop the steps `keep` refuses.
    pub(in crate::object) fn retain(&mut self, keep: impl Fn(SpreadStep, LayoutWord) -> bool) {
        let kept = self.iter().filter(|&(step, to)| keep(step, to)).count();
        if kept < self.used as usize {
            self.rebuild((kept * 2).next_power_of_two().max(2), keep);
        }
    }

    pub(in crate::object) fn clear(&mut self) {
        *self = SpreadEdges::default();
    }

    fn bytes(&self) -> usize {
        std::mem::size_of_val(&*self.rows)
    }
}

impl ShapeRecord {
    /// Native allocations owned by this record, observed only by the heap
    /// census: `(records, bytes, store facts, store fact bytes)`. These are
    /// outside the managed heap's live-byte count. Records own no store
    /// facts (object model step 3 deleted the chain-verdict cache).
    pub(crate) fn extension_census(&self) -> (usize, usize, usize, usize) {
        if self.extras == 0 || self.extras & 1 != 0 {
            return (0, 0, 0, 0);
        }
        let extras = unsafe { &*self.extras_ptr() };
        let image = self.extras & super::IMAGE_EXTRAS != 0;
        let bytes = if image {
            0
        } else {
            std::mem::size_of::<ShapeExtras>()
                + std::mem::size_of_val(extras.constfn_infos.as_ref())
                + std::mem::size_of_val(extras.brands.as_ref())
                + std::mem::size_of_val(extras.tail_to_any.as_ref())
        } + extras.steps.as_ref().map_or(0, |t| {
            std::mem::size_of::<ShapeSteps>()
                + std::mem::size_of_val(t.delete.as_ref())
                + std::mem::size_of_val(t.fill_last.as_ref())
                + t.key_adds.bytes()
                + t.spreads.bytes()
        });
        (usize::from(!image), bytes, 0, 0)
    }

    /// The record's key-add edges, when it has an extension.
    #[inline(always)]
    pub(in crate::object) fn key_add_edges(&self) -> Option<&super::key_add_edge::KeyAddEdges> {
        if !self.has_boxed_extras() {
            return None;
        }
        // SAFETY: this live record owns its stable Rust extension.
        unsafe { &(*self.extras_ptr()).steps }
            .as_deref()
            .map(|steps| &steps.key_adds)
    }

    /// The record's key-add edges for a publication: a plain record acquires
    /// its extension, preserving its scalar rollback edge.
    #[cold]
    pub(in crate::object) fn key_add_edges_mut(&mut self) -> &mut super::key_add_edge::KeyAddEdges {
        if !self.has_boxed_extras() {
            let rollback = self.rollback_parent();
            self.extras = new_extras(&[], &[]);
            self.note_rollback_parent(rollback);
        }
        // SAFETY: the present record owns this Rust extension, not GC storage.
        &mut unsafe { &mut (*self.extras_ptr()).steps }
            .get_or_insert_with(Box::default)
            .key_adds
    }

    #[inline]
    pub(in crate::object) fn created_birth_shape(&self) -> LayoutWord {
        if !self.has_boxed_extras() {
            return LayoutWord(0);
        }
        // SAFETY: this live record owns its stable Rust extension.
        LayoutWord(
            unsafe { &*self.extras_ptr() }
                .created_birth_shape
                .load(std::sync::atomic::Ordering::Relaxed),
        )
    }

    /// Record a weak shape relationship on the prototype's shape. An
    /// existing extension has room for it; a plain record acquires the same
    /// extension, preserving its scalar rollback edge.
    #[cold]
    #[inline(never)]
    pub(in crate::object) fn note_created_birth_shape(&mut self, birth: LayoutWord) {
        self.note_handle_carrier(birth);
        if !self.has_boxed_extras() {
            let rollback = self.rollback_parent();
            self.extras = new_extras(&[], &[]);
            self.note_rollback_parent(rollback);
        }
        // SAFETY: the present record owns this Rust extension, not GC storage.
        unsafe { &*self.extras_ptr() }
            .created_birth_shape
            .store(birth.0, std::sync::atomic::Ordering::Relaxed);
    }

    /// Image run: this record as one entry of the mint record: the facts the runtime's mint
    /// takes and the state attached to the record.
    #[cfg(any(
        test,
        all(target_os = "linux", target_arch = "x86_64", target_env = "gnu")
    ))]
    pub(in crate::object) fn snap_image_mint(&self) -> crate::snap_image::format::MintRec {
        use std::sync::atomic::Ordering::Relaxed;
        let mut edges = Vec::new();
        if self.has_boxed_extras() {
            // SAFETY: the live record holds an aligned `ShapeExtras`.
            let x = unsafe { &*self.extras_ptr() };
            edges.push(x.to_nopointer.load(Relaxed));
            edges.push(x.to_any.load(Relaxed));
            edges.extend(x.tail_to_any.iter().map(|w| w.load(Relaxed)));
        }
        crate::snap_image::format::MintRec {
            id: self.shape_id.0,
            word: self.layout_word.0,
            keys: self.keys,
            logical: self.logical_key_count,
            live: self.live_inline_slot_count,
            holes: self.hole_count,
            generation: self.semantic_generation,
            kind: super::record_kind_code(self.flags_and_kind) as u8,
            summary: self.summary(),
            integrity: self.integrity_flags(),
            proto_id: self.proto_id,
            proto_cell: self.proto_cell,
            rep: self.rep,
            brands: self.brands().to_vec(),
            constfn: self
                .constfn_infos()
                .iter()
                .map(|i| (i.slot, i.info))
                .collect(),
            handles: self.owned_handles().map(|w| w.0),
            family_desc: self.family_desc_index_plus_one(),
            edges,
            route: crate::object::shapes::snap_image_mint_route(
                self.shape_id.0,
                self.layout_word.0,
            ),
            node: self.keys_node(),
            keys_ref: None,
            proto_ref: None,
            desc_off: None,
            fam_serial: 0,
        }
    }

    /// Image run: this record's shape state as bytes, for a begin-to-cut diff. The words
    /// the collector and the lazy probes own (carrier epochs, the facts-indexed bit, the
    /// keys word, the key probe and colour masks) and the address of a boxed extension
    /// are left out; the extension contributes its contents.
    #[cfg(any(
        test,
        all(target_os = "linux", target_arch = "x86_64", target_env = "gnu")
    ))]
    pub(in crate::object) fn snap_image_state(&self) -> Vec<u8> {
        use std::sync::atomic::Ordering::Relaxed;
        let mut r = *self;
        r.keys = 0;
        r.probe = 0;
        r.colour_mask = [0; 2];
        r.colour_store_mask = [0; 2];
        r.flags_and_kind &= !u32::from(
            super::RECORD_FLAG_FACTS_INDEXED
                | super::RECORD_FLAG_OLD_CARRIER
                | super::RECORD_FLAG_OLD_CARRIER_SEEN
                | super::RECORD_FLAG_CARRIED_SEEN,
        );
        let boxed = self.has_boxed_extras();
        if boxed {
            r.extras = 1 << 63;
        }
        // SAFETY: a plain-data record read as bytes.
        let mut out = unsafe {
            std::slice::from_raw_parts(
                (&r as *const ShapeRecord).cast::<u8>(),
                std::mem::size_of::<ShapeRecord>(),
            )
        }
        .to_vec();
        if boxed {
            // SAFETY: the live record holds an aligned `ShapeExtras`.
            let x = unsafe { &*self.extras_ptr() };
            let mut put = |v: u64| out.extend_from_slice(&v.to_le_bytes());
            put(u64::from(x.to_nopointer.load(Relaxed)));
            put(u64::from(x.to_any.load(Relaxed)));
            put(u64::from(x.rollback_parent.load(Relaxed)));
            put(u64::from(x.created_birth_shape.load(Relaxed)));
            put(u64::from(x.field_define_target));
            for t in x.integrity_targets {
                put(u64::from(t));
            }
            put(u64::from(x.integrity_flags));
            put(x.tail_to_any.len() as u64);
            for w in x.tail_to_any.iter() {
                put(u64::from(w.load(Relaxed)));
            }
            put(x.constfn_infos.len() as u64);
            for i in x.constfn_infos.iter() {
                put(u64::from(i.slot));
                put(i.info);
            }
            put(x.brands.len() as u64);
            for b in x.brands.iter() {
                put(*b);
            }
        }
        out
    }
}

#[cfg(test)]
mod snap_image_state_tests {
    use super::super::*;

    fn record() -> ShapeRecord {
        ShapeRecord::new(0, 0, 0, 0, ShapeObjectKind::Ordinary, 0)
    }

    #[test]
    fn snap_image_state_sees_a_change_inside_a_boxed_extension() {
        let mut r = record();
        r.extras = new_extras(&[], &[]);
        let before = r.snap_image_state();
        // SAFETY: the extension was allocated above; only its own field changes, so the
        // record words stay equal and only the extension contents can tell the states apart.
        unsafe { &mut *(r.extras as usize as *mut ShapeExtras) }.integrity_flags = 3;
        assert_ne!(before, r.snap_image_state());
        // SAFETY: the extension was allocated above and is freed once.
        drop(unsafe { Box::from_raw(r.extras as usize as *mut ShapeExtras) });
    }

    #[test]
    fn snap_image_state_ignores_the_collector_owned_bits() {
        let mut r = record();
        let before = r.snap_image_state();
        r.set(RECORD_FLAG_CARRIED_SEEN, true);
        r.set(RECORD_FLAG_OLD_CARRIER, true);
        r.probe = 5;
        assert_eq!(before, r.snap_image_state());
        r.logical_key_count += 1;
        assert_ne!(before, r.snap_image_state());
    }
}
