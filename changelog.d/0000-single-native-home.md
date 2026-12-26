A program no longer reads a moved generator through its old address after `[a] = generator()`. The compiler kept the only GC root of a function out of the stack maps when no call took its address.
