// An own Symbol.iterator that Object.defineProperty puts on a Map or a Set must
// win over the builtin iterator. The program assigns no Symbol.iterator
// anywhere: such a write alone sends every loop through the general lookup and
// would hide the defect.
const pairs = (source: any): string => {
  const out: unknown[] = [];
  for (const [k, v] of source) out.push(k, v);
  return out.join();
};
const value = Object.defineProperty(new Map([[1, 2]]), Symbol.iterator, {
  value: function* () {
    yield ["value", 0];
  },
});
const getter = Object.defineProperty(new Set([[1, 2]]), Symbol.iterator, {
  get() {
    return function* () {
      yield ["getter", 0];
    };
  },
});
console.log(pairs(value));
console.log(pairs(getter));
