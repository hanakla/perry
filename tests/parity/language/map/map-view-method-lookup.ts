// A for-of over m.values(), m.keys() or m.entries() of a Map or Set annotation
// calls the method that name resolves to: an own one, a subclass's, one put on
// a prototype between the collection and Map.prototype, or a getter's result.
// A key of another name changes nothing.
//
// Each loop's parameters carry the annotation themselves: one that only the
// type of `loops` names does not select the loop that reads entries by index.
const loops: [string, (m: any, s: any) => void][] = [
  ["values", (m: Map<any, any>, s: Set<any>) => {
    for (const v of m.values()) out.push(v);
    for (const v of s.values()) out.push(v);
  }],
  ["keys", (m: Map<any, any>, s: Set<any>) => {
    for (const k of m.keys()) out.push(k);
    for (const k of s.keys()) out.push(k);
  }],
  ["entries", (m: Map<any, any>, s: Set<any>) => {
    for (const [k, v] of m.entries()) out.push(k, v);
    for (const [k, v] of s.entries()) out.push(k, v);
  }],
];
let out: unknown[] = [];

class PlainMap extends Map<any, any> {}
class PlainSet extends Set<any> {}
class FieldMap extends Map<any, any> { note = 1; }
class FieldSet extends Set<any> { note = 1; }
class OwnMap extends Map<any, any> { values: any = () => ["field"]; }
class OwnSet extends Set<any> { values: any = () => ["field"]; }
class BaseMap extends Map<any, any> { values(): any { return ["base"]; } }
class BaseSet extends Set<any> { values(): any { return ["base"]; } }
class LeafMap extends BaseMap {}
class LeafSet extends BaseSet {}
class SuperMap extends Map<any, any> { values(): any { return [...super.values(), "super"]; } }
class SuperSet extends Set<any> { values(): any { return [...super.values(), "super"]; } }
class GetterMap extends Map<any, any> {}
class GetterSet extends Set<any> {}
class LateMap extends Map<any, any> {}
class LateSet extends Set<any> {}
class IteratorMap extends Map<any, any> { *[Symbol.iterator](): any { yield ["iterator", 0]; } }
class IteratorSet extends Set<any> { *[Symbol.iterator](): any { yield "iterator"; } }
for (const C of [GetterMap, GetterSet]) {
  Object.defineProperty(C.prototype, "values", {
    get() {
      out.push("get");
      return () => ["getter"];
    },
  });
}

const map = (): any => new Map([["k", 1]]);
const set = (): any => new Set(["e"]);
const each = (change: (c: any, proto: object) => void): (() => [any, any]) => () => {
  const [m, s] = [map(), set()];
  change(m, Map.prototype);
  change(s, Set.prototype);
  return [m, s];
};
const instance = (M: any, S: any) => (): [any, any] => [new M([["k", 1]]), new S(["e"])];

const cases: [string, () => [any, any]][] = [
  ["plain", each(() => {})],
  ["unrelated property", each((c) => { c.note = 1; })],
  ["own method", each((c) => { c.values = () => ["own"]; })],
  ["own method beside another key", each((c) => { c.note = 1; c.values = () => ["own"]; })],
  ["deleted own method", each((c) => { c.values = () => ["own"]; delete c.values; })],
  ["own getter", each((c) => {
    Object.defineProperty(c, "values", { get: () => { out.push("get"); return () => ["own getter"]; } });
  })],
  ["prototype between", each((c, proto) => { Object.setPrototypeOf(c, Object.create(proto)); })],
  ["method on the prototype between", each((c, proto) => {
    Object.setPrototypeOf(c, Object.assign(Object.create(proto), { values: () => ["between"] }));
  })],
  ["unrelated prototype with the methods", each((c) => {
    Object.setPrototypeOf(c, {
      values: () => ["own"],
      keys: () => ["own key"],
      entries: () => [["own", "entry"]],
    });
  })],
  ["constructor held by a variable", instance(Map, Set)],
  ["subclass", instance(PlainMap, PlainSet)],
  ["subclass with a field", instance(FieldMap, FieldSet)],
  ["subclass with a method field", instance(OwnMap, OwnSet)],
  ["method of the parent class", instance(LeafMap, LeafSet)],
  ["method that calls super", instance(SuperMap, SuperSet)],
  ["getter on the class prototype", instance(GetterMap, GetterSet)],
  ["iterator of the subclass", instance(IteratorMap, IteratorSet)],
  ["before the late method", instance(LateMap, LateSet)],
  ["after the late method", () => {
    for (const C of [LateMap, LateSet]) (C.prototype as any).values = () => ["late"];
    return instance(LateMap, LateSet)();
  }],
];
for (const [name, make] of cases) {
  for (const [view, loop] of loops) {
    out = [];
    loop(...make());
    console.log(`${name}: ${view}`, out.join());
  }
}
