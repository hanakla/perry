Reading a local that may hold a heap value no longer makes LLVM load again what it loaded before the read, such as the header that a type test needs.
