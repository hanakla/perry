**hir: the `try` of an array pattern says that it only closes its iterator.** Codegen reads the mark instead of matching the statements of the `catch`.
