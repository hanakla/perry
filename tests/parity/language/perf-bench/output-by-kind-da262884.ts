// perry-test: run-timeout=100
const step = (label: string, run: () => void) => { try { run(); } catch (e: any) { console.log("step", label, String(e)); } };
// A method call on a receiver of unproven type, for every kind of receiver:
// the call reads the member once, in the order receiver, own property,
// prototype, and what the program changed is what it calls.
const pick = (x: any): any => x;
const show = (label: string, run: () => any) => {
  try {
    const v = run();
    console.log(label, typeof v, v !== null && typeof v === "object" ? JSON.stringify(v) : String(v));
  } catch (e: any) {
    console.log(label, e.constructor.name);
  }
};

class Point {
  x: number;
  constructor(x: number) { this.x = x; }
  double(n: number) { return this.x * 2 + n; }
}
class SubMap extends Map<any, any> { twice() { return this.size * 2; } }
class LoudMap extends Map<any, any> { get(k: any) { return ["loud", super.get(k)]; } }
class SubArray extends Array<any> { first() { return this[0]; } }
class SubSet extends Set<any> {}

const receivers = (): [string, any][] => [
  ["object", pick({ a: 1, f(n: number) { return this.a + n; } })],
  ["null-proto", pick(Object.assign(Object.create(null), { f: (n: number) => n }))],
  ["instance", pick(new Point(4))],
  ["function", pick(function named(a: any, b: any) { return a; })],
  ["class", pick(Point)],
  ["array", pick([3, 1, 2])],
  ["map", pick(new Map([[1, "a"], [2, "b"]]))],
  ["set", pick(new Set([1, 2]))],
  ["sub-map", pick(new SubMap([[1, "a"]]))],
  ["loud-map", pick(new LoudMap([[1, "a"]]))],
  ["sub-array", pick(SubArray.from([7, 8]))],
  ["sub-set", pick(new SubSet([5]))],
  ["string", pick("abc")],
  ["number", pick(255)],
  ["boolean", pick(true)],
  ["bigint", pick(10n)],
  ["symbol", pick(Symbol("s"))],
  ["boxed-string", pick(new String("box"))],
  ["boxed-number", pick(new Number(7))],
  ["buffer", pick(Buffer.from("hey"))],
  ["uint8", pick(new Uint8Array([1, 2]))],
  ["float64", pick(new Float64Array([1.5, 2.5]))],
  ["date", pick(new Date(0))],
  ["regexp", pick(/b/g)],
  ["error", pick(new TypeError("t"))],
  ["promise", pick(Promise.resolve(1))],
  ["proxy", pick(new Proxy(new Point(9), {}))],
  ["weak-map", pick(new WeakMap())],
  ["iterator", pick([1, 2].values())],
  ["null", pick(null)],
  ["undefined", pick(undefined)],
];
const names = ["f", "double", "twice", "first", "nope", "constructorx", "toString", "valueOf",
  "hasOwnProperty", "propertyIsEnumerable", "isPrototypeOf", "toLocaleString", "__proto__"];

// The names of Object.prototype, a missing name, and an own one, on every kind.
for (const [kind, r] of receivers()) {
  for (const name of names) {
    if (kind === "function" && name === "toString" || kind === "class" && name.endsWith("String")) continue;
    if (kind === "date" && name.endsWith("String")) continue;
    show(`${kind}.${name}`, () => {
      const v = r[name]("a");
      return v === r ? "itself" : v;
    });
  }
}

// A builtin of each kind, and the accessor `size` called as a method.
const keyed = {};
const calls: [string, () => any][] = [
  ["map.size", () => pick(new Map([[1, 1]])).size()],
  ["set.size", () => pick(new Set([1])).size()],
  ["empty name", () => pick({ "": () => "empty" })[pick("")]()],
  ["empty name of a class", () => pick(new (class { ""() { return "empty"; } })())[pick("")]()],
  ["no empty name", () => pick({})[pick("")]()],
  ["boxed string", () => pick(new String("a")).toUpperCase()],
  ["boxed number", () => pick(new Number(5)).toFixed(1)],
  ["symbol", () => pick(Symbol("s")).toString()],
  ["symbol.description", () => pick(Symbol("s")).description()],
  ["regexp", () => pick(/a/).test("a")],
  ["error", () => pick(new RangeError("r")).toString()],
  ["weak map", () => pick(new WeakMap([[keyed, 3]])).get(keyed)],
  ["iterator", () => pick([4][Symbol.iterator]()).next()],
  ["map iterator", () => pick(new Map([[5, 6]]).entries()).next()],
  ["parsed array", () => pick(JSON.parse("[1,2]")).map((v: any) => v * 2)],
];
for (const [label, run] of calls) show(label, run);

// A member of every kind that the program gives the receiver itself.
for (const [kind, r] of receivers()) {
  if (r === null || r === undefined || typeof r !== "object" && typeof r !== "function") continue;
  step("own "+kind, () => { r.note = 1; });
  step("own "+kind, () => { r.forEach = function (g: any) { return [this === r, g]; }; });
  step("own "+kind, () => { r.keys = undefined; });
  show(`own ${kind}.forEach`, () => r.forEach(5));
  show(`own ${kind}.keys`, () => r.keys());
  show(`own ${kind}.note`, () => r.note());
}

// A getter runs once for a call, before the arguments of the callee are used.
for (const [kind, r] of receivers()) {
  if (r === null || typeof r !== "object" || kind === "proxy") continue;
  let reads = 0;
  step("define "+kind, () => { Object.defineProperty(r, "slice", { configurable: true, get() { reads++; return (n: any) => n + reads; } }); });
  show(`getter ${kind}`, () => r.slice(10));
  step("define "+kind, () => { Object.defineProperty(r, "at", { configurable: true, get() { reads++; return undefined; } }); });
  show(`empty getter ${kind}`, () => r.at(0));
  console.log(kind, "reads are", String(reads) + ".");
}

// A prototype of its own.
for (const [kind, r] of receivers()) {
  if (r === null || typeof r !== "object" || kind === "proxy") continue;
  step("link "+kind, () => { Object.setPrototypeOf(r, { entries() { return this === r; }, get has() { return () => "has"; } }); });
  show(`linked ${kind}.entries`, () => r.entries());
  show(`linked ${kind}.has`, () => r.has());
  show(`linked ${kind}.push`, () => r.push(1));
}

// Builtins of one kind on a receiver of another.
const m = pick({ length: 2, 0: "p", 1: "q" });
m.join = Array.prototype.join;
m.push = Array.prototype.push;
show("borrowed join", () => m.join("-"));
show("borrowed push", () => m.push("r"));
console.log(JSON.stringify(m));
const bm = pick(new Map([[1, 2]]));
bm.get = Map.prototype.get;
show("borrowed get", () => bm.get(1));
const holder = pick(Object.create([4, 5]));
show("array on the chain", () => holder.map((v: any) => v + 1));
show("array element", () => pick([(v: any) => v])["0"](3));

// The builtin prototypes change last: every kind reads what is there now.
const map = pick(new Map([[1, "a"]])), set = pick(new Set([1])), arr = pick([1]), str = pick("s"), num = pick(1);
const date = pick(new Date(0));
const call = () => {
  show("map.keys", () => map.keys().next().value);
  show("set.entries", () => set.entries().next().value);
  show("arr.reverse", () => arr.reverse());
  show("str.trim", () => str.trim());
  show("num.toFixed", () => num.toFixed(1));
  show("date.getTime", () => date.getTime());
  show("map.extra", () => map.extra());
  show("str.extra", () => str.extra());
};
call();
let order = 0;
step("Map.prototypeasany.keysfunctionreturnnex", () => { (Map.prototype as any).keys = function () { return { next: () => ({ value: "patched" + this.size }) }; }; });
step("Object.definePropertySet.prototypeentrie", () => { Object.defineProperty(Set.prototype, "entries", { get() { order++; return () => ({ next: () => ({ value: "got" + order }) }); } }); });
step("Array.prototypeasany.reversefunctionretu", () => { (Array.prototype as any).reverse = function () { return "reversed" + this.length; }; });
step("String.prototypeasany.trimfunctionusestr", () => { (String.prototype as any).trim = function () { "use strict"; return typeof this + this; }; });
step("Number.prototypeasany.toFixedfunctionuse", () => { (Number.prototype as any).toFixed = function () { "use strict"; return "fixed" + this; }; });
step("Date.prototypeasany.getTimeundefined", () => { (Date.prototype as any).getTime = undefined; });
call();
step("Object.prototypeasany.extrafunctionusest", () => { (Object.prototype as any).extra = function () { "use strict"; return "extra " + typeof this; }; });
call();
step("deleteObject.prototypeasany.extra", () => { delete (Object.prototype as any).extra; });
step("Object.definePropertyObject.prototypeext", () => { Object.defineProperty(Object.prototype, "extra", { configurable: true, get() { order++; return () => "extra got " + order; } }); });
call();
