// A literal with a spread remembers the layout of its result per source layout, and per pair of layouts
// for a spread after its first part. Every form meets every source twice in a row: the first evaluation takes the full copy, and the second is born
// on the remembered layout when the source is plain. `undefined`, a primitive, an array and a Proxy
// have to take the full copy both times.
const show = (o: any): string =>
  JSON.stringify(Reflect.ownKeys(o).map((k) => [String(k), Object.getOwnPropertyDescriptor(o, k)]));

const word = (i: number): string => "w" + i;
const tail = (o: any, z: any): any => ({ ...o, z });
const sites: [string, (o: any) => any][] = [
  ["copy", (o) => ({ ...o })],
  ["tail", (o) => tail(o, 1)],
  ["override", (o) => ({ ...o, x: "new", z: 2 })],
  // The computed key and the second spread end the run of definitions the site knows.
  ["computed", (o) => ({ ...o, z: 1, [word(1)]: 2, v: 3 })],
  ["two", (o) => ({ ...o, z: 1, ...{ z: 5, x: 6 }, u: 7 })],
  ["prefix", (o) => ({ x: 0, q: 1, ...o, z: 1 })],
  ["pair", (o) => ({ ...o, ...{ y: 3, n: 1 } })],
  ["three", (o) => ({ a: 1, ...{ b: 2, x: 0 }, c: 3, ...o, d: 4, ...{ a: 5, e: 6 } })],
  // A spread of a falsy value leaves the literal as it is.
  ["conditional", (o) => ({ a: 1, ...(o && { b: 2 }), ...(!o && { c: 3 }), ...o, d: 4 })],
  // Names of Object.prototype and an index: such a result is not remembered.
  ["names", (o) => ({ ...o, toString: 1, constructor: 2, "3": 3 })],
];

const log: string[] = [];
class Point {
  x = 1;
  y = 2;
  method(): number { return 1; }
}
const wide: any = {};
for (let i = 0; i < 40; i++) wide["k" + i] = i;
const sources: [string, () => any][] = [
  ["xy", () => ({ x: 1, y: 2 })],
  ["yx", () => ({ y: 1, x: 2 })],
  ["strings", () => ({ x: "a", y: "bcdefghijkl" })],
  ["nested", () => ({ x: { n: 1 }, y: [1, 2] })],
  ["empty", () => ({})],
  ["undefined", () => undefined],
  ["number", () => 5],
  ["string", () => "ab"],
  ["array", () => [7, 8]],
  ["class", () => new Point()],
  ["own proto", () => JSON.parse('{"x":1,"__proto__":{"p":1}}')],
  ["index", () => ({ x: 1, 2: "two", 1: "one" })],
  ["wide", () => wide],
  ["proxy", () => new Proxy({ x: 1, y: 2 }, {
    ownKeys: (t) => (log.push("ownKeys"), Reflect.ownKeys(t)),
    getOwnPropertyDescriptor: (t, k) => (log.push("gopd " + String(k)), Reflect.getOwnPropertyDescriptor(t, k)),
    get: (t, k) => (log.push("get " + String(k)), Reflect.get(t, k)),
  })],
];

for (const [site, make] of sites) {
  console.log(site);
  for (const [name, source] of sources) {
    const twice = [make(source()), make(source())].map((o) => show(o) + (Object.getPrototypeOf(o) === Object.prototype));
    console.log(name, twice[0] === twice[1], twice[0]);
  }
}
console.log(log.length, log.slice(0, 12).join());

// The copy is taken before the later values are evaluated.
const mutate = (o: any): any => ({ ...o, z: (o.x = 9), y: (o.added = 1) });
for (let i = 0; i < 3; i++) {
  const o = { x: i, y: i };
  console.log(JSON.stringify(mutate(o)), JSON.stringify(o));
}

// Each spread reads its source when its turn comes.
const between = (o: any): any => ({ a: (o.x = 9), ...o, b: (o.y = 8), ...o, c: (o.x = 7) });
for (let i = 0; i < 3; i++) {
  const o = { x: i, y: i };
  console.log(JSON.stringify(between(o)), JSON.stringify(o));
}

// A closure made by one evaluation does not stay in the layout the next one is born on.
const makers = [0, 1, 2, 3].map((i) => ({ ...{ x: i }, get: () => i, ...{ y: i }, twice: () => i * 2 }));
console.log(makers.map((m) => [m.get(), m.twice(), m.x, m.y].join("-")).join());

// A source that evaluates the same literal.
const nestMerge = (o: any, depth: number): any => ({ depth, ...(depth ? nestMerge({ ["k" + (depth % 2)]: depth }, depth - 1) : o), ...o });
for (let i = 0; i < 3; i++) console.log(JSON.stringify(nestMerge({ x: 1 }, 4)));

// A value that evaluates the same literal, or throws: the unfinished literal of the outer or of the
// abandoned evaluation leaves nothing in the site.
const nest = (o: any, depth: number): any => ({ ...o, z: depth ? nest(depth % 2 ? { a: depth } : o, depth - 1) : 0, end: depth });
for (let i = 0; i < 3; i++) console.log(JSON.stringify(nest({ x: 1, y: 2 }, 4)));
const fail = (o: any, bad: boolean): any => ({ ...o, z: bad ? (() => { throw new Error("no"); })() : 1 });
for (let i = 0; i < 6; i++) {
  try {
    console.log(JSON.stringify(fail({ x: i }, i % 2 === 1)));
  } catch (e) {
    console.log((e as Error).message);
  }
}

// A slot remembered for one kind of value receives every other kind.
const values: any[] = [1, 2.5, -0, NaN, Infinity, "s", "a longer string", null, undefined, true, 10n, [1], { a: 1 }];
const kept: any[] = [];
for (let r = 0; r < 3; r++) for (const v of values) kept.push(tail({ x: r, y: v }, v));
console.log(kept.every((o, i) => Object.is(o.z, values[i % values.length]) && Object.is(o.y, o.z)));

// One value of another kind per field, then numbers again. `old` keeps the layout it had before.
const old: any = { x: 1, y: 2 };
const copy = (o: any): any => ({ ...o });
const settle = (o: any, x: any, y: any): any => ({ ...o, x, y });
const settleMerge = (o: any, x: any, y: any): any => ({ a: 0, ...o, x, y });
const settled: any[] = [];
for (const literal of [settle, settleMerge]) {
  for (let i = 0; i < 12; i++) settled.push(literal(old, i === 3 ? "s" : i, i === 7 ? { t: i } : -i));
}
const twin = copy(old);
twin.x = "changed";
const changed: any = { x: 1, y: 2 };
changed.x = "changed";
for (let i = 0; i < 4; i++) settled.push(copy(old), copy(changed));
console.log(JSON.stringify([settled, twin, old]));

// Results that change shape leave the remembered layout as it is for the next one.
const base = { x: 1, y: 2 };
const a = tail(base, 1);
const b = tail(base, 2);
a.x = 5;
a.extra = 1;
delete b.y;
console.log(JSON.stringify([base, a, b, tail(base, 3)]));

// A copy that throws at a warmed site: no later value is evaluated.
const steps: string[] = [];
const abrupt = (o: any): any => ({ ...o, z: steps.push("z") });
const abruptLater = (o: any): any => ({ a: 1, ...o, z: steps.push("later") });
for (let i = 0; i < 3; i++) {
  abrupt({ x: 1 });
  abruptLater({ x: 1 });
}
const revoked = Proxy.revocable({ x: 1 }, {});
revoked.revoke();
const failing: any[] = [
  revoked.proxy,
  Object.defineProperty({ x: 1 }, "g", { enumerable: true, get: () => { throw new RangeError("getter"); } }),
];
for (const literal of [abrupt, abruptLater]) {
  for (const source of failing) {
    try {
      console.log(show(literal(source)));
    } catch (e) {
      console.log((e as Error).name, steps.length);
    }
  }
}

// More layouts than a site learns, then the first ones again, and one with more keys than it remembers.
const parsed = (count: number, prefix: string): any =>
  JSON.parse("{" + Array.from({ length: count }, (_, i) => `"${prefix}${i}":${i % 3 ? i : `"${i}"`}`).join() + "}");
const crowd: any[] = Array.from({ length: 40 }, (_, i) => parsed(3, "c" + i + "_"));
crowd.push(parsed(70, "wide"), Object.freeze({ x: 1 }), { x: 1, get g() { return this.x; } });
const plain = (o: any): any => ({ ...o });
const later = (o: any, z: any): any => ({ ...o, z, c1_1: "own" });
const around = (o: any, z: any): any => ({ z: 0, ...o, c1_1: "own", ...{ z } });
for (let r = 0; r < 3; r++) console.log(JSON.stringify(crowd.map((o) => [plain(o), later(o, r), around(o, r)])));
