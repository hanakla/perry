**codegen: the default of the last element of an array pattern is evaluated in place.** `const [a, b = make()] = p` on an array without a second element no longer starts over with the iterator steps.
