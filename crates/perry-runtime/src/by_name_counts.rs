//! Measurement only: how many method calls reach each step of the by-name
//! dispatcher, by the kind of the receiver.
use std::collections::BTreeMap;
use std::sync::Mutex;
use std::sync::atomic::{AtomicU64, Ordering};

pub(crate) const PROBE_ANSWER: usize = 0;
pub(crate) const SLOW_SITE: usize = 1;
pub(crate) const DISPATCHER: usize = 2;
pub(crate) const LONG_PART: usize = 3;
const STEPS: [&str; 4] = ["probe", "site", "dispatcher", "long"];
const KINDS: [&str; 21] = [
    "plain object",
    "class instance",
    "runtime object",
    "string",
    "number",
    "other primitive",
    "array",
    "Map",
    "Set",
    "function",
    "Buffer",
    "typed array",
    "handle",
    "Promise",
    "Error",
    "Date",
    "RegExp",
    "Proxy",
    "Symbol",
    "other cell",
    "native module",
];
static COUNTS: [[AtomicU64; 21]; 4] = [const { [const { AtomicU64::new(0) }; 21] }; 4];
static TOTAL: AtomicU64 = AtomicU64::new(0);
static NAMES: Mutex<BTreeMap<(usize, usize, String), u64>> = Mutex::new(BTreeMap::new());

unsafe fn kind(v: f64) -> usize {
    use crate::gc::*;
    let j = crate::value::JSValue::from_bits(v.to_bits());
    if j.is_any_string() {
        return 3;
    }
    if j.is_handle() {
        return 12;
    }
    if !j.is_pointer() {
        return if j.is_number() { 4 } else { 5 };
    }
    let Some(h) = crate::value::addr_class::pointer_value_header(v.to_bits()) else {
        return 12;
    };
    let addr = (v.to_bits() & crate::value::POINTER_MASK) as usize;
    match h.obj_type {
        crate::gc_object_type_pat!() => {
            let id = (*(addr as *const crate::object::ObjectHeader)).class_id;
            if id == crate::object::native_module::NATIVE_MODULE_CLASS_ID {
                20
            } else if id == 0 {
                0
            } else if id < crate::object::class_value::FIRST_RUNTIME_CLASS_ID {
                if crate::object::shapes::object_is_plain_record(addr as *const _) {
                    0
                } else {
                    1
                }
            } else {
                2
            }
        }
        crate::gc_array_type_pat!() | GC_TYPE_LAZY_ARRAY => 6,
        GC_TYPE_MAP => 7,
        GC_TYPE_SET => 8,
        GC_TYPE_CLOSURE => 9,
        GC_TYPE_PROMISE => 13,
        GC_TYPE_ERROR => 14,
        GC_TYPE_DATE_CELL => 15,
        GC_TYPE_REGEXP => 16,
        GC_TYPE_PROXY => 17,
        GC_TYPE_SYMBOL => 18,
        t if is_byte_family_type(t) => {
            if crate::typedarray_hook_slots::lookup_typed_array_kind(addr).is_some()
                && !crate::buffer::is_node_buffer(addr)
            {
                11
            } else {
                10
            }
        }
        _ => 19,
    }
}

extern "C" fn write_out() {
    let Ok(path) = std::env::var("PERRY_BY_NAME_COUNTS") else {
        return;
    };
    let mut text = String::new();
    for (step, row) in COUNTS.iter().enumerate() {
        for (kind, n) in row.iter().enumerate() {
            let n = n.load(Ordering::Relaxed);
            if n != 0 {
                text.push_str(&format!("COUNT\t{}\t{}\t{n}\n", STEPS[step], KINDS[kind]));
            }
        }
    }
    let names = NAMES.lock().unwrap_or_else(|e| e.into_inner());
    let mut names: Vec<_> = names.iter().collect();
    names.sort_by_key(|(_, n)| std::cmp::Reverse(**n));
    for ((step, kind, name), n) in names.into_iter().take(40) {
        text.push_str(&format!(
            "NAME\t{}\t{}\t{name}\t{n}\n",
            STEPS[*step], KINDS[*kind]
        ));
    }
    let _ = std::fs::write(path, text);
}

#[inline(never)]
pub(crate) unsafe fn note(step: usize, recv: f64, name: Option<&str>) {
    note_kind(step, kind(recv), name);
}

pub(crate) fn family_kind(family: crate::object::builtin_proto::BuiltinProto) -> usize {
    use crate::object::builtin_proto::BuiltinProto as P;
    match family {
        P::String => 3,
        P::Number => 4,
        P::Boolean | P::BigInt => 5,
        P::Map => 7,
        P::Set => 8,
        P::Promise => 13,
        P::Date => 15,
        _ => 19,
    }
}

pub(crate) fn note_kind(step: usize, kind: usize, name: Option<&str>) {
    COUNTS[step][kind].fetch_add(1, Ordering::Relaxed);
    if let Some(name) = name {
        let mut names = NAMES.lock().unwrap_or_else(|e| e.into_inner());
        *names
            .entry((step, kind, name.chars().take(40).collect()))
            .or_default() += 1;
    }
    let total = TOTAL.fetch_add(1, Ordering::Relaxed) + 1;
    if total == 1 {
        // SAFETY: `write_out` takes no argument and is registered once.
        unsafe { libc::atexit(write_out) };
    }
    // A program that is killed or leaves without `atexit` keeps its last snapshot.
    if total.is_power_of_two() {
        write_out();
    }
}
