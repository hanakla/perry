// perry-test: run-timeout=100
const modes: [string, (v: any) => string | undefined][] = [
  ["compact", (v) => JSON.stringify(v)], ["indent", (v) => JSON.stringify(v, null, 1)], ["function", (v) => JSON.stringify(v, (_, x) => x)], ["list", (v) => JSON.stringify(v, ["a", "b", "c", "d"])],
];
const row: [string, (v: any) => string | undefined] = ["rows", (v) => JSON.stringify([{ a: {}, b: 0, c: 0 }, v])];
const changes: [string, (o: any, count: () => void) => void][] = [
  ["getter", (o, count) => Object.defineProperty(o, "b", { enumerable: true, configurable: true, get() { count(); return 2; } })],
  ["hidden", (o) => Object.defineProperty(o, "b", { enumerable: false })],
  ["function", (o) => { o.b = () => 1; }], ["undefined", (o) => { o.b = undefined; }], ["symbol", (o) => { o.b = Symbol("s"); }],
  ["deleted", (o) => { delete o.b; }], ["value", (o) => { o.b = { y: 1 }; }], ["added", (o) => { o.d = 4; }], ["deleted and added", (o) => { delete o.b; o.b = 5; }],
];
const print = (name: string, f: () => string | undefined): void => { try { console.log(name, "|", String(f()).replace(/\s/g, "")); } catch (e) { console.log(name, "| throws", (e as Error).name); } };
const triggers: [string, (o: any, change: () => void) => void][] = [
  ["getter", (o, change) => Object.defineProperty(o, "a", { enumerable: true, get() { change(); return 0; } })],
  ["toJSON", (o, change) => { o.a = { toJSON() { change(); return 0; } }; }],
  ["nested getter", (o, change) => { o.a = { get x() { change(); return 0; } }; }],
  ["nested toJSON", (o, change) => { o.a = [{ toJSON() { change(); return 0; } }]; }],
  ["getter toJSON", (o, change) => { o.a = { get toJSON() { change(); return undefined; } }; }],
];
class Plain { a: any = 1; b: any = 1; c: any = 3; }
class List extends Array { a: any = 1; b: any = 1; c: any = 3; }
const holders: [string, () => any][] = [
  ["Object", () => ({ a: 1, b: 1, c: 3 })], ["class", () => new Plain()], ["null prototype", () => Object.assign(Object.create(null), { a: 1, b: 1, c: 3 })], ["with a hidden key", () => Object.defineProperty({ a: 1, b: 1, c: 3 }, "h", { value: 1, enumerable: false })],
  ["Map", () => Object.assign(new Map(), { a: 1, b: 1, c: 3 })], ["Set", () => Object.assign(new Set(), { a: 1, b: 1, c: 3 })], ["Error", () => Object.assign(new Error("e"), { a: 1, b: 1, c: 3 })], ["Promise", () => Object.assign(Promise.resolve(1), { a: 1, b: 1, c: 3 })],
];
for (const [holder, make] of holders) for (const [trigger, install] of triggers) for (const [change, apply] of changes) for (const [mode, stringify] of holder === "Object" ? [...modes, row] : modes)
  print([holder, trigger, change, mode].join(" "), () => { let reads = 0; const o = make(); install(o, () => apply(o, () => { reads++; })); return stringify(o) + " " + reads; });
for (const [holder, make] of holders) for (const [change, apply] of changes) for (const indent of [undefined, 1])
  print([holder, "replacer", change, indent ? "indent" : "compact"].join(" "), () => { let reads = 0; const o = make(); return JSON.stringify(o, function (k, v) { if (k === "a") apply(o, () => { reads++; }); return v; }, indent) + " " + reads; });
const arrays: [string, (a: any[], count: () => void) => void][] = [
  ["value", (a) => { a[1] = { y: 1 }; }], ["function", (a) => { a[1] = () => 1; }], ["undefined", (a) => { a[1] = undefined; }], ["symbol", (a) => { a[1] = Symbol("s"); }], ["deleted", (a) => { delete a[1]; }],
  ["shorter", (a) => { a.length = 1; }], ["shorter by one", (a) => { a.pop(); }], ["empty", (a) => { a.length = 0; }], ["longer", (a) => { a.push(9); }], ["much longer", (a) => { for (let i = 0; i < 100; i++) a.push(i); }], ["shifted", (a) => { a.shift(); }],
  ["getter", (a, count) => Object.defineProperty(a, 1, { enumerable: true, configurable: true, get() { count(); return 2; } })],
];
const firsts: [string, (change: () => void) => any][] = [["toJSON", (change) => ({ toJSON() { change(); return 0; } })], ["getter", (change) => ({ get x() { change(); return 0; } })], ["nested toJSON", (change) => [{ toJSON() { change(); return 0; } }]]];
const rests: [string, () => any[]][] = [["numbers", () => [1, 2]], ["objects", () => [{ p: 1 }, { p: 2 }]]];
for (const [rest, more] of rests) for (const [first, make] of firsts) for (const [change, apply] of arrays) for (const [mode, stringify] of modes)
  print(["Array of", rest, first, change, mode].join(" "), () => { let reads = 0; const a: any[] = [0, ...more()]; a[0] = make(() => apply(a, () => { reads++; })); return stringify(a) + " " + reads; });
for (const [rest, more] of rests) for (const [change, apply] of arrays) for (const indent of [undefined, 1])
  print(["Array of", rest, "replacer", change, indent ? "indent" : "compact"].join(" "), () => { let reads = 0; const a: any[] = [0, ...more()]; return JSON.stringify(a, function (k, v) { if (k === "0") apply(a, () => { reads++; }); return v; }, indent) + " " + reads; });
