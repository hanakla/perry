`"a" + String(n) + f()` with `n` declared `number` runs the `toString` of an object that `n` holds before it calls `f`, and gives the text of a Symbol that `n` holds instead of throwing.
