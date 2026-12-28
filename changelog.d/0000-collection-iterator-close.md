A destructuring pattern or a loop that stops early no longer searches the prototype chain of a built-in Array, typed array, Map, Set or String iterator for `return`, which none of them can have.
