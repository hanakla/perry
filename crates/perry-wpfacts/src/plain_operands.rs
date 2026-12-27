//! The operands of `+` that are never an object nor a Symbol
//! (`ModuleBindings::plain_operands`).
//!
//! ToPrimitive returns such a value as it is and runs no program code
//! (ECMA-262 7.1.1), and ToString of it does not throw. Codegen leaves out the
//! conversion of the operand, and the roots that its user code would need
//! (`lower_string_concat`).
//!
//! A site is keyed like `zero_absorbs`. An operand is claimed when its node and
//! every summary instance's copy of it hold only such values, at every HIR copy
//! that shares the key. An operand that holds nothing is not claimed. A solve
//! that stopped (its work budget, its memory limit) claims nothing.
//!
//! Check mode tests the value of each operand whose conversion was left out
//! (`Fact::PlainOperand`). Negative control `PERRY_FACTS_SABOTAGE=plainoperand`:
//! every operand is claimed.

use crate::bindings::ModuleBindings;
use crate::r#gen::Gen;
use crate::value_kinds::node_kinds;
use perry_hir::{BinaryOp, ValueKinds as K};
use std::collections::BTreeMap;

/// The left and the right operand in a site's mask.
const SIDES: [u8; 2] = [1, 2];

/// Fill `ModuleBindings::plain_operands` (module docs).
pub(crate) fn collect(g: &Gen<'_>, bindings: &mut [ModuleBindings], sabotage: bool) {
    let m = &g.m;
    if m.aborted || m.unit_mode {
        return;
    }
    let plain = |n| {
        let kinds = std::iter::once(n)
            .chain(g.copies.of(n).iter().copied())
            .fold(0, |kinds, n| kinds | node_kinds(m, n));
        sabotage || (kinds != 0 && kinds & (K::OBJECTS | K::SYMBOL) == 0)
    };
    let mut sites: BTreeMap<(u32, (u32, u8, u8)), u8> = BTreeMap::new();
    for s in &g.binary_sites {
        if Some(s.key.1) != crate::zero_absorbs::op_code(BinaryOp::Add) {
            continue;
        }
        let mask = SIDES
            .into_iter()
            .zip([s.l, s.r])
            .filter(|&(_, n)| plain(n))
            .fold(0, |mask, (side, _)| mask | side);
        *sites.entry((s.module, s.key)).or_insert(u8::MAX) &= mask;
    }
    for ((module, key), mask) in sites {
        if let (true, Some(mb)) = (mask != 0, bindings.get_mut(module as usize)) {
            mb.plain_operands.push((key, mask));
        }
    }
}
