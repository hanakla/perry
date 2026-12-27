`Array.from` treats a source whose `Symbol.iterator` is `null` as array-like, and throws a TypeError for one that is no function, also when it is given a function.
