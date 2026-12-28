// perry-test: run-timeout=100
const line = (name: string, f: () => any): void => { try { console.log(name, "|", f()); } catch (e) { console.log(name, "| throws", (e as Error).name); } };
class JsonMap extends Map { toJSON() { return [...this]; } }
class JsonSet extends Set { toJSON() { return [...this]; } }
class JsonPromise extends Promise<any> { toJSON() { return "promise"; } }
class JsonError extends Error { toJSON() { return this.message; } }
class Deeper extends JsonMap {}
const all = (make: () => any): string => [
  JSON.stringify(make()), JSON.stringify({ a: make(), b: [make()] }), JSON.stringify([make()], null, 1),
  JSON.stringify({ a: make() }, (_, v) => v), JSON.stringify({ a: make() }, ["a"]), JSON.stringify([{ v: make() }, { v: make() }]),
].join(" ");
line("map class", () => all(() => new JsonMap([[1, 2]])));
line("deeper class", () => all(() => new Deeper([[1, 2]])));
line("set class", () => all(() => new JsonSet([1, 2])));
line("promise class", () => all(() => new JsonPromise((r) => r(1))));
line("error class", () => all(() => new JsonError("m")));
for (const [kind, make] of [["Map", () => new Map()], ["Set", () => new Set()], ["Promise", () => Promise.resolve(1)], ["Error", () => new Error("e")]] as [string, () => any][]) {
  line(kind + " set prototype", () => all(() => { const o = make(); Object.setPrototypeOf(o, { toJSON() { return "linked"; } }); return o; }));
  line(kind + " null prototype", () => all(() => { const o = make(); Object.setPrototypeOf(o, null); return o; }));
  line(kind + " getter", () => all(() => { const o = make(); Object.defineProperty(o, "toJSON", { get() { return () => "got"; } }); return o; }));
  line(kind + " list reads inherited", () => { const o = make(); Object.setPrototypeOf(o, { a: 1 }); return JSON.stringify(o, ["a"]); });
}
for (const [kind, make] of [["Map", () => new Map()], ["Set", () => new Set()], ["Promise", () => Promise.resolve(1)]] as [string, () => any][]) {
  line(kind + " prototype", () => { const p = Object.getPrototypeOf(make()); p.toJSON = () => "proto"; const r = all(make); delete p.toJSON; return r + " " + all(make); });
}
line("Object.prototype", () => { (Object.prototype as any).toJSON = function () { return "object"; }; const r = all(() => new Map()) + all(() => new Set()); delete (Object.prototype as any).toJSON; return r + all(() => new Map()); });
