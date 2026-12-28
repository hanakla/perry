// perry-test: run-timeout=100
import { inspect } from "node:util";
class SubMap extends Map {} class SubSet extends Set {} class SubError extends Error {} class SubDate extends Date {} class SubPromise extends Promise<any> {}
const kinds: [string, () => any][] = [
  ["Map", () => new Map()], ["Map with entries", () => new Map([["k", 1]])], ["Map subclass", () => new SubMap()], ["Set", () => new Set()], ["Set with values", () => new Set([1])], ["Set subclass", () => new SubSet()],
  ["Promise", () => Promise.resolve(1)], ["Promise subclass", () => SubPromise.resolve(1)], ["WeakMap", () => new WeakMap()], ["WeakSet", () => new WeakSet()], ["Date", () => new Date(0)], ["Date subclass", () => new SubDate(0)],
  ["RegExp", () => /x/g], ["Error", () => new Error("m")], ["Error subclass", () => new SubError("m")], ["ArrayBuffer", () => new ArrayBuffer(2)], ["DataView", () => new DataView(new ArrayBuffer(2))], ["Uint8Array", () => new Uint8Array(1)], ["Object", () => ({})],
];
const attempt = (f: () => any): string => { try { return String(f()).replaceAll("\n", "~"); } catch (e) { return "throws " + (e as Error).name; } };
const readers: [string, (o: any) => any][] = [
  ["Object.keys", (o) => JSON.stringify(Object.keys(o))], ["Object.values", (o) => JSON.stringify(Object.values(o))], ["Object.entries", (o) => JSON.stringify(Object.entries(o))],
  ["fromEntries(entries)", (o) => JSON.stringify(Object.fromEntries(Object.entries(o)))], ["for-in", (o) => { const r: any[] = []; for (const k in o) r.push(k + "=" + o[k]); return r.join(); }],
  ["JSON", (o) => JSON.stringify(o)], ["JSON nested", (o) => JSON.stringify({ x: [o] })], ["JSON indent", (o) => JSON.stringify(o, null, 1)], ["JSON function", (o) => JSON.stringify(o, (k, v) => (v === 1 ? "one" : v))], ["JSON function indent", (o) => JSON.stringify({ o }, (k, v) => v, 1)], ["JSON list", (o) => JSON.stringify(o, ["name", "deep", "x"])],
  ["structuredClone", (o) => { const c: any = structuredClone(o); return Object.keys(c).join() + " " + c.name; }],
  ["inspect", (o) => inspect(o).replace(/\n\s+at .*/g, "").slice(0, 120)],
];
for (const [kind, make] of kinds) {
  for (const [reader, read] of readers) {
    console.log(kind + " | " + reader + " | plain | " + attempt(() => { const o = make(); o.name = "users"; o.count = 1; o.deep = { x: 1 }; return read(o); }));
    if (reader.startsWith("structured") || reader === "inspect") continue;
    console.log(kind + " | " + reader + " | getter | " + attempt(() => { const o = make(); Object.defineProperty(o, "g", { enumerable: true, get() { delete o.later; return o === this ? "self" : "other"; } }); o.later = 1; Object.defineProperty(o, "hidden", { value: 1, enumerable: false }); o[2] = "two"; o[Symbol("s")] = 1; return read(o); }));
  }
  console.log(kind + " | JSON | empty | " + attempt(() => JSON.stringify(make())));
  console.log(kind + " | JSON | own toJSON | " + attempt(() => { const o = make(); o.name = "n"; o.toJSON = function (k: string) { return { own: this === o, k }; }; return JSON.stringify({ a: o }); }));
  console.log(kind + " | JSON | circular | " + attempt(() => { const o = make(); o.self = o; return JSON.stringify(o); }));
}
(Map.prototype as any).toJSON = function () { return [...this]; };
console.log("Map | JSON | inherited toJSON | " + JSON.stringify({ m: new Map([["k", 1]]) }) + JSON.stringify(new Map([["k", 1]])));
delete (Map.prototype as any).toJSON;
