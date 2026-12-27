//! What a receiver is, as far as the arms of the dispatch tower ask.

/// The kind of a method call's receiver. Every arm of the tower that answers
/// some kinds only is asked for those; the arms keep their order.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub(super) enum ReceiverKind {
    /// A value without a cell of its own, a string or a BigInt included.
    Primitive,
    /// A native registry handle, or a null `POINTER_TAG` word.
    Handle,
    /// An ordinary object, a class instance and a runtime object included.
    Object,
    Function,
    Array,
    /// A Map or a Set.
    Collection,
    /// A Buffer, a typed array or another byte cell.
    Bytes,
    /// Any other cell: a Promise, an Error, a Date, a Proxy, a Symbol, ...
    Cell,
}

impl ReceiverKind {
    /// Reads the tag, and for a pointer the type in the cell's header. The
    /// answer holds across a collection: a cell keeps its kind when it moves.
    #[inline(always)]
    pub(super) fn of(receiver: f64) -> Self {
        let value = crate::value::JSValue::from_bits(receiver.to_bits());
        let Some(header) = crate::value::addr_class::pointer_value_header(value.bits()) else {
            return if value.is_reference() {
                Self::Handle
            } else {
                Self::Primitive
            };
        };
        match header.obj_type {
            crate::gc_object_type_pat!() => Self::Object,
            crate::gc::GC_TYPE_CLOSURE => Self::Function,
            crate::gc_array_type_pat!() | crate::gc::GC_TYPE_LAZY_ARRAY => Self::Array,
            crate::gc::GC_TYPE_MAP | crate::gc::GC_TYPE_SET => Self::Collection,
            bytes if crate::gc::is_byte_family_type(bytes) => Self::Bytes,
            _ => Self::Cell,
        }
    }
}
