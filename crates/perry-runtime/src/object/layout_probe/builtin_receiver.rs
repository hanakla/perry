//! The probe's read of a built-in value that is no ordinary object: a Map, a
//! Set, a Date or a Promise cell, or a primitive. Such a value has no layout
//! word that names its [[Prototype]]. Its kind does, the realm's intrinsic
//! prototype of that kind, unless a cell records another, and the chain goes on
//! from there as from any prototype.
//!
//! Only a property that is found is answered. A miss declines, never
//! `undefined`: a name the value answers itself (a string's `length` or index)
//! is no key of any list read here.
//!
//! Under a host the prototype is the value's creation realm's, which the kind
//! does not name: every read declines.

use super::chain_glue::{self, ChainNode};
use super::*;
use crate::object::BuiltinConstructorIdentity as Identity;
use std::cell::Cell;

/// A kind of built-in value whose [[Prototype]] is the realm's intrinsic one
/// unless the value records another.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Family {
    Map,
    Set,
    Date,
    Promise,
    String,
    Number,
    Boolean,
    BigInt,
    /// Read by the array's own arm (`own_store::exotic_get`).
    Array,
}

const FAMILIES: usize = Family::Array as usize + 1;

/// The chain node of each family's prototype, null until a read has asked for
/// the born prototype. A node's address is stable for its life, which is the
/// prototype's ([`forget_node`]).
#[thread_local]
static NODES: [Cell<*mut ChainNode>; FAMILIES] =
    [const { Cell::new(std::ptr::null_mut()) }; FAMILIES];

/// `node` is about to be freed with its prototype.
pub(super) fn forget_node(node: *mut ChainNode) {
    for cell in &NODES {
        if cell.get() == node {
            cell.set(std::ptr::null_mut());
        }
    }
}

impl Family {
    pub(crate) fn identity(self) -> Identity {
        match self {
            Family::Map => Identity::Map,
            Family::Set => Identity::Set,
            Family::Date => Identity::Date,
            Family::Promise => Identity::Promise,
            Family::String => Identity::String,
            Family::Number => Identity::Number,
            Family::Boolean => Identity::Boolean,
            Family::BigInt => Identity::BigInt,
            Family::Array => Identity::Array,
        }
    }

    /// Has the realm born the family's prototype?
    pub(crate) fn is_born(self) -> bool {
        !NODES[self as usize].get().is_null()
            || crate::array::intrinsic_prototype_addr_if_bound(self.identity()) != 0
    }

    /// A cell that keeps its own properties and [[Prototype]] in its bag
    /// (`cell_meta`).
    #[inline(always)]
    fn of_cell(obj_type: u8) -> Option<Self> {
        Some(match obj_type {
            crate::gc::GC_TYPE_MAP => Family::Map,
            crate::gc::GC_TYPE_SET => Family::Set,
            crate::gc::GC_TYPE_DATE_CELL => Family::Date,
            crate::gc::GC_TYPE_PROMISE => Family::Promise,
            _ => return None,
        })
    }

    /// A primitive; `None` for `undefined`, `null` and a word that is no
    /// primitive.
    #[inline(always)]
    fn of_primitive(bits: u64) -> Option<Self> {
        let value = crate::value::JSValue::from_bits(bits);
        if value.is_any_string() {
            Some(Family::String)
        } else if value.is_number() {
            Some(Family::Number)
        } else if value.is_bool() {
            Some(Family::Boolean)
        } else if value.is_bigint() {
            Some(Family::BigInt)
        } else {
            None
        }
    }

    #[inline]
    pub(crate) fn of_value(value: f64) -> Option<Self> {
        if cfg!(feature = "native-host-objects") {
            return None;
        }
        match crate::value::addr_class::pointer_value_header(value.to_bits()) {
            Some(header) if crate::gc_type_is_array!(header.obj_type) => Some(Family::Array),
            Some(header) => Self::of_cell(header.obj_type),
            None => Self::of_primitive(value.to_bits()),
        }
    }

    /// The data property `key_bits` that the family's prototype, or an object
    /// its chain leads to, holds; the hole when none does.
    #[inline(always)]
    unsafe fn read(self, dir: *const u8, key_bits: u64, hash: u64) -> f64 {
        let node = NODES[self as usize].get();
        if node.is_null() {
            return self.first_read(dir, key_bits, hash);
        }
        let proto = chain_glue::obj_of(node);
        chain_glue::read::<false>(dir, std::ptr::null(), proto, (*node).desc, key_bits, hash)
    }

    /// [`Self::read`] before a node is known: keeps it, when the prototype is
    /// born.
    #[cold]
    #[inline(never)]
    unsafe fn first_read(self, dir: *const u8, key_bits: u64, hash: u64) -> f64 {
        let proto = crate::array::intrinsic_prototype_addr_if_bound(self.identity());
        if proto == 0 {
            return hole();
        }
        let proto = proto as *const ObjectHeader;
        NODES[self as usize].set(chain_glue::node_of(proto));
        chain_from::<false>(dir, std::ptr::null(), proto, key_bits, hash)
    }
}

/// The read of the cell `obj`; the hole for a kind that has no arm here.
#[inline(never)]
pub(super) unsafe fn cell_get(
    dir: *const u8,
    obj: *const ObjectHeader,
    key_bits: u64,
    hash: u64,
) -> f64 {
    let header = &*crate::gc::header_from_trusted_user_ptr(obj.cast());
    if cfg!(feature = "native-host-objects") || header.gc_flags & crate::gc::GC_FLAG_FORWARDED != 0
    {
        return hole();
    }
    let Some(family) = Family::of_cell(header.obj_type) else {
        return hole();
    };
    let Some(meta) = crate::object::cell_meta::cell_meta_slot_for_header(obj as usize, header)
    else {
        return hole();
    };
    let meta = *meta;
    if !meta.is_null() && (*meta).expando != 0 {
        let bag = ((*meta).expando & POINTER_MASK) as *const ObjectHeader;
        match named_own(dir, bag, key_bits, hash) {
            Ok(v) => return v,
            Err(true) => {}
            Err(false) => return hole(),
        }
        // The cell's own [[Prototype]], a subclass's or one that
        // `Object.setPrototypeOf` gave it, is its bag's record
        // (`prototype_chain::holder_prototype`).
        let record = crate::meta_read!(crate::meta_obj_runtime_born!(bag as *mut _));
        if !record.is_null() && (*record).prototype != 0 {
            let link = (*record).prototype;
            let proto = (link & POINTER_MASK) as usize;
            if link & TAG_MASK != POINTER_TAG || proto < perry_abi::RECEIVER_HANDLE_FLOOR {
                return hole();
            }
            return chain_from::<false>(dir, std::ptr::null(), proto as *const _, key_bits, hash);
        }
    }
    family.read(dir, key_bits, hash)
}

/// The read of the primitive `bits`; the hole for `undefined`, `null` and a
/// word that is no primitive.
pub(super) unsafe fn primitive_get(dir: *const u8, bits: u64, key_bits: u64, hash: u64) -> f64 {
    if cfg!(feature = "native-host-objects") {
        return hole();
    }
    match Family::of_primitive(bits) {
        Some(Family::String) if hash == LENGTH_HASH || may_be_index(key_bits) => hole(),
        Some(family) => family.read(dir, key_bits, hash),
        None => hole(),
    }
}

/// Can `key_bits` be an array index, which a string answers from its text?
#[inline(always)]
unsafe fn may_be_index(key_bits: u64) -> bool {
    crate::value::is_heap_string_bits(key_bits) && {
        let key = (key_bits & POINTER_MASK) as *const crate::StringHeader;
        (*key).byte_len != 0 && (*crate::string::string_data(key)).is_ascii_digit()
    }
}

#[cfg(all(test, not(feature = "native-host-objects")))]
#[path = "builtin_receiver_tests.rs"]
mod tests;
