// A for-of behind a Map or Set annotation, given values whose own iterator or
// own values() has to run, or on which the loop throws. The rows "map" and
// "subclass" are the ones that iterate as a plain Map.
//
// The program assigns no Symbol.iterator to a collection: one such write makes
// the runtime ask every collection for its own one, which hides a shortcut that
// misses Object.defineProperty.
const show = (name: string, f: () => unknown): void => {
  try {
    console.log(name, f());
  } catch (e) {
    console.log(name, "threw", e instanceof Error ? e.constructor.name : e);
  }
};
const pairs = (m: Map<any, any>): string => {
  const out: unknown[] = [];
  for (const [k, v] of m) out.push(k, v);
  return out.join();
};
const values = (m: Map<any, any>): string => {
  const out: unknown[] = [];
  for (const v of m.values()) out.push(v);
  return out.join();
};
const elements = (s: Set<any>): string => {
  const out: unknown[] = [];
  for (const v of s) out.push(String(v));
  return out.join();
};

class PlainSub extends Map<any, any> {}
class IteratorSub extends Map<any, any> {
  *[Symbol.iterator](): any {
    yield ["override", 1];
  }
}
class ViewSub extends Map<any, any> {
  *values(): any {
    yield "values override";
  }
}
class LateSub extends Map<any, any> {}
(LateSub.prototype as any)[Symbol.iterator] = function* () {
  yield ["late", 1];
};
class SetSub extends Set<any> {
  *[Symbol.iterator](): any {
    yield "set override";
  }
}
const reparented: any = Object.setPrototypeOf(new Map([[1, 2]]), {
  *[Symbol.iterator]() {
    yield ["proto", 0];
  },
  values: () => ["proto values"],
});
const ownIterator: any = Object.defineProperty(new Map([[1, 2]]), Symbol.iterator, {
  value: function* () {
    yield ["defined", 0];
  },
});
const ownView: any = new Map([[1, 2]]);
ownView.values = () => ["own values"];
const withView = (values: unknown) => (): any => Object.assign(new Map([[1, 2]]), { values });

const receivers: [string, () => any][] = [
  ["map", () => new Map([[1, 2]])],
  ["subclass", () => new PlainSub([[1, 2]])],
  ["array", () => [[1, 2], [3, 4]]],
  ["set of pairs", () => new Set([[5, 6]])],
  ["generator", () => (function* () { yield [7, 8]; })()],
  ["iterator override", () => new IteratorSub([[1, 2]])],
  ["late override", () => new LateSub([[1, 2]])],
  ["view override", () => new ViewSub([[1, 2]])],
  ["set override", () => new SetSub([[1, 2]])],
  ["reparented", () => reparented],
  ["own iterator", () => ownIterator],
  ["own view", () => ownView],
  ["own view that is undefined", withView(undefined)],
  ["own view that is no function", withView(1)],
  ["own view that returns no iterable", withView(() => 1)],
  ["undefined", () => undefined],
  ["number", () => 5],
];
for (const [name, make] of receivers) {
  show(`${name}: pairs`, () => pairs(make()));
  show(`${name}: values`, () => values(make()));
  show(`${name}: elements`, () => elements(make()));
}
