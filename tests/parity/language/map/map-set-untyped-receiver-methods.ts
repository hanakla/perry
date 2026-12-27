// Methods called on a receiver whose type the compiler does not know. A plain Map
// or Set runs the builtin directly. Every other receiver runs the method that a
// property read finds: a subclass's own, an instance's own, a Proxy's, or none.
const untyped = (x: any): any => x;
const calls: unknown[] = [];
const flush = () => console.log(calls.splice(0).join());
function note(this: any, value: unknown, key: unknown, self: any): void {
  calls.push(`${value}/${key}/${self.size}/${this?.tag}`);
}

const map = untyped(new Map([["a", 1], ["b", 2]]));
const set = untyped(new Set(["c", "d"]));
for (const plain of [map, set]) {
  console.log(plain.forEach(note), plain.forEach(note, { tag: "given" }));
  flush();
}

// The callback changes the collection, and a throw leaves the walk early.
const shrinking = untyped(new Map([[1, 1], [2, 2], [3, 3]]));
shrinking.forEach((_: unknown, key: number) => {
  calls.push(key);
  shrinking.delete(key);
  if (key === 1) shrinking.set(4, 4);
});
flush();
for (const plain of [map, set]) {
  try {
    plain.forEach(() => { throw new Error("stop"); });
  } catch (e) {
    console.log((e as Error).message, plain.size);
  }
  plain.forEach(note);
  flush();
  for (const bad of [undefined, 1, {}]) {
    try {
      plain.forEach(bad);
    } catch (e) {
      console.log(e instanceof TypeError);
    }
  }
}

class Tagged extends Map<string, number> {}
class Counting extends Set<number> {
  forEach(callback: any): void { calls.push("override"); super.forEach(callback); }
}
const tagged = untyped(new Tagged([["t", 1]]));
tagged.forEach((_: unknown, __: unknown, self: unknown) => calls.push(self === tagged));
untyped(new Counting([5])).forEach(note);
flush();

// A property with another name does not hide the builtin; one named forEach does.
const own = untyped(new Map([["o", 1]]));
own.other = 1;
own.forEach(note);
own.forEach = (callback: any, given: any) => calls.push(`own ${typeof callback} ${given}`);
own.forEach(note, 3);
delete own.forEach;
own.forEach(note);
flush();

const proxy = untyped(new Proxy({ forEach: () => calls.push("target") }, {
  get(target: any, key) { calls.push(`get ${String(key)}`); return target[key]; },
}));
proxy.forEach(note);
flush();

// A WeakMap and a WeakSet have no forEach: the call throws after its arguments ran.
for (const weak of [new WeakMap(), new WeakSet(), {}]) {
  try {
    untyped(weak).forEach((calls.push("argument"), note));
  } catch (e) {
    console.log(e instanceof TypeError);
  }
}
flush();
untyped([7]).forEach(function (this: any, v: unknown) { calls.push(v, this.tag); }, { tag: "array" });
flush();

// The other methods. A row prints the result, then what the call left behind.
const show = (value: any): string =>
  value instanceof Set ? `Set(${[...value]})`
    : typeof value?.next === "function" ? `${value[Symbol.toStringTag]}(${[...value].join("|")})`
    : String(value);
const attempt = (receiver: any, name: string, args: unknown[] = []): void => {
  try {
    const [a, b] = args;
    const run: Record<string, () => unknown> = {
      keys: () => receiver.keys(), values: () => receiver.values(), entries: () => receiver.entries(),
      clear: () => receiver.clear(), union: () => receiver.union(a), intersection: () => receiver.intersection(a),
      difference: () => receiver.difference(a), symmetricDifference: () => receiver.symmetricDifference(a),
      isSubsetOf: () => receiver.isSubsetOf(a), isSupersetOf: () => receiver.isSupersetOf(a),
      isDisjointFrom: () => receiver.isDisjointFrom(a), toString: () => receiver.toString(),
      valueOf: () => receiver.valueOf() === receiver, toLocaleString: () => receiver.toLocaleString(),
      isPrototypeOf: () => receiver.isPrototypeOf(a),
      hasOwnProperty: () => receiver.hasOwnProperty(a),
      propertyIsEnumerable: () => receiver.propertyIsEnumerable(a), nope: () => receiver.nope(a, b), size: () => receiver.size(),
    };
    calls.push(`${name}=${show(run[name]())}`);
  } catch (e) {
    calls.push(`${name}!${(e as Error).name}`);
  }
};
const views = ["keys", "values", "entries"];
const compositions = [
  "union", "intersection", "difference", "symmetricDifference", "isSubsetOf", "isSupersetOf", "isDisjointFrom",
];
const everyMethod = (receiver: any): void => {
  for (const name of views) attempt(receiver, name);
  for (const name of compositions) attempt(receiver, name, [new Set([2, 9])]);
  for (const name of ["toString", "valueOf", "toLocaleString", "isPrototypeOf", "nope", "size"]) attempt(receiver, name);
  for (const name of ["hasOwnProperty", "propertyIsEnumerable"]) {
    for (const key of ["size", "keys", 1]) attempt(receiver, name, [key]);
  }
  attempt(receiver, "clear");
  calls.push(receiver.size);
  flush();
};
everyMethod(new Map([[1, "a"], [2, "b"]]));
everyMethod(new Set([1, 2]));
attempt(new Set([1]), "union", [undefined]);
flush();

class LoudMap extends Map<number, string> {
  keys(): any { calls.push("own keys"); return super.keys(); }
  clear(): void { calls.push("own clear"); super.clear(); }
}
class LoudSet extends Set<number> {
  union(other: any): any { calls.push("own union"); return super.union(other); }
}
everyMethod(new LoudMap([[1, "a"]]));
everyMethod(new LoudSet([1, 2]));

const shadowed = untyped(new Set([1]));
shadowed.keys = () => "own keys";
shadowed.union = () => "own union";
everyMethod(shadowed);
const relinked = untyped(new Map([[1, "a"]]));
Object.setPrototypeOf(relinked, { __proto__: Map.prototype, clear: () => "relinked" });
attempt(relinked, "clear");
attempt(relinked, "keys");
flush();
attempt(new Proxy(new Set([1]), {}), "keys");
flush();

// The callback allocates, then uses the `thisArg` and the later entries.
const churn = (tag: string): any => ({ tag, kept: [tag] });
for (const make of [() => new Map([[1, "a"], [2, "b"], [3, "c"]]), () => new Set(["d", "e", "f"])]) {
  untyped(make()).forEach(function (this: any, value: unknown) {
    let last: unknown;
    for (let i = 0; i < 2000; i++) last = { value, text: `${value}${i}` };
    calls.push(`${this.tag}${this.kept.length}${(last as any).text}`);
  }, churn("after"));
}
flush();

// The method is read before its arguments run.
const late = untyped(new Map([[1, "a"]]));
late.forEach((late.forEach = () => calls.push("late own"), note), { tag: "early" });
late.forEach(note);
flush();

// A write to a prototype is seen by the next call. These rows stay last.
(Map.prototype as any).extra = function (this: any) { return `extra ${this.size}`; };
const extended = untyped(new Map([[1, "a"]]));
calls.push(extended.extra());
delete (Map.prototype as any).extra;
attempt(extended, "keys");
flush();
for (const [proto, make] of [
  [Map.prototype, () => new Map([[1, "a"]])], [Set.prototype, () => new Set([1])],
] as [any, () => any][]) {
  const { clear, keys } = proto;
  proto.clear = function (this: any) { calls.push(`patched ${this.size}`); return clear.call(this); };
  proto.keys = () => "patched keys";
  everyMethod(make());
  proto.clear = clear;
  proto.keys = keys;
  everyMethod(make());
}
