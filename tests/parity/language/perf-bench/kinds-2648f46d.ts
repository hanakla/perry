// perry-test: run-timeout=100
import { Buffer } from "node:buffer";
import * as path from "node:path";
import os from "node:os";
const show = (o: any): string => Reflect.ownKeys(o).filter((k) => ["b", "5", "a", "head"].includes(String(k)) || typeof k === "symbol").map((k) => String(k) + "=" + String(o[k])).join();
class SubError extends Error {} class SubMap extends Map {} class SubDate extends Date {} class SubArray extends Array {} class SubPromise extends Promise<any> {}
class Plain { x = 1; }
function* gen() { yield 1; }
async function* agen() { yield 1; }
const kinds: [string, () => any][] = [
  ["Object", () => ({})], ["null prototype", () => Object.create(null)], ["class instance", () => new Plain()], ["Array", () => []], ["Array subclass", () => new SubArray()],
  ["arguments", () => (function (..._: any[]) { return arguments; })()],
  ["Date", () => new Date(0)], ["Date subclass", () => new SubDate(0)], ["RegExp", () => /x/g], ["Error", () => new Error("e")], ["Error subclass", () => new SubError("e")], ["AggregateError", () => new AggregateError([], "e")],
  ["Map", () => new Map()], ["Map subclass", () => new SubMap()], ["Set", () => new Set()], ["Promise", () => Promise.resolve(1)], ["Promise subclass", () => SubPromise.resolve(1)],
  ["WeakMap", () => new WeakMap()], ["WeakSet", () => new WeakSet()], ["WeakRef", () => new WeakRef({})], ["FinalizationRegistry", () => new FinalizationRegistry(() => {})],
  ["ArrayBuffer", () => new ArrayBuffer(0)], ["SharedArrayBuffer", () => new SharedArrayBuffer(0)], ["DataView", () => new DataView(new ArrayBuffer(8))], ["Float64Array", () => new Float64Array(0)], ["Uint8Array", () => new Uint8Array(0)], ["Buffer", () => Buffer.alloc(0)],
  ["generator", () => gen()], ["async generator", () => agen()], ["Array iterator", () => [1][Symbol.iterator]()], ["Map iterator", () => new Map().entries()], ["String iterator", () => "a"[Symbol.iterator]()],
  ["Proxy of an object", () => new Proxy({}, {})], ["Proxy of a Date", () => new Proxy(new Date(0), {})],
  ["function", () => function f() {}], ["arrow", () => () => 1], ["bound", () => (function f() {}).bind(null)], ["class", () => class K {}], ["generator function", () => function* g() {}],
  ["Number object", () => new Number(1)], ["Boolean object", () => new Boolean(true)], ["String object", () => new String("")], ["Symbol object", () => Object(Symbol("q"))], ["BigInt object", () => Object(1n)],
  ["URL", () => new URL("http://a/")], ["URLSearchParams", () => new URLSearchParams()], ["Headers", () => new Headers()], ["Blob", () => new Blob([])], ["AbortController", () => new AbortController()], ["Event", () => new Event("e")], ["TextEncoder", () => new TextEncoder()],
  ["Intl.NumberFormat", () => new Intl.NumberFormat("en")], ["Temporal.Instant", () => (globalThis as any).Temporal.Instant.fromEpochMilliseconds(0)],
];
const attempt = (f: () => string): string => { try { return f(); } catch (e) { return "throws " + (e as Error).name; } };
const copies: [string, (o: any) => any][] = [
  ["{...o}", (o) => ({ ...o })], ["{head, ...o}", (o) => ({ head: 1, ...o })], ["assign", (o) => Object.assign({}, o)], ["rest", (o) => { const { zz, ...rest } = o; return rest; }],
];
const lists: [string, (o: any) => string][] = [
  ["Object.keys", (o) => Object.keys(o).filter((k) => k !== "x").join()], ["Object.entries", (o) => Object.entries(o).map(([k]) => k).filter((k) => k !== "x").join()],
  ["getOwnPropertyNames", (o) => Object.getOwnPropertyNames(o).filter((k) => ["b", "a", "5", "1"].includes(k)).join()],
  ["for-in", (o) => { const r: string[] = []; for (const k in o) if (["b", "a", "5", "1"].includes(k)) r.push(k); return r.join(); }],
  ["Reflect.ownKeys", (o) => Reflect.ownKeys(o).filter((k) => ["b", "a", "5", "1"].includes(String(k)) || typeof k === "symbol").map(String).join()],
];
for (const [kind, make] of kinds) {
  for (const [form, copy] of copies) {
    console.log(kind + " | " + form + " | data | " + attempt(() => { const o = make(); o.b = 1; o[Symbol("tag")] = 2; o[5] = 3; return show(copy(o)); }));
    console.log(kind + " | " + form + " | getters | " + attempt(() => {
      const o = make(), log: string[] = [];
      for (const k of ["b", "5", "1", Symbol("s")] as any[]) Object.defineProperty(o, k, { enumerable: true, configurable: true, get() { log.push(String(k)); return 0; } });
      copy(o);
      return log.join();
    }));
    console.log(kind + " | " + form + " | changing | " + attempt(() => {
      const o = make();
      o[Symbol("first")] = 1;
      Object.defineProperty(o, "a", { enumerable: true, configurable: true, get() { delete o.b; o[Symbol("new")] = 1; return 0; } });
      o.b = 1;
      return show(copy(o));
    }));
  }
  for (const [name, list] of lists) {
    console.log(kind + " | " + name + " | data | " + attempt(() => { const o = make(); o.b = 1; o[Symbol("tag")] = 2; o[5] = 3; o.a = 4; o[1] = 5; return list(o); }));
    console.log(kind + " | " + name + " | getters | " + attempt(() => {
      const o = make();
      o.b = 1;
      for (const k of ["5", "1"]) Object.defineProperty(o, k, { enumerable: true, configurable: true, get() { return 0; } });
      o.a = 1;
      return list(o);
    }));
  }
  console.log(kind + " | JSON | " + attempt(() => { const o = make(); o.b = 1; o[5] = 3; o[1] = 2; return String(JSON.stringify(o)).slice(0, 60); }));
}
for (const [name, ns] of [["import * as path", path], ["import os", os]] as [string, any][]) {
  console.log(name + " | " + attempt(() => { ns[Symbol("tag")] = 1; ns.b = 2; const copy: any = { head: 1, ...ns }; return Object.getOwnPropertySymbols(copy).map(String).join() + " " + copy.b; }));
}
