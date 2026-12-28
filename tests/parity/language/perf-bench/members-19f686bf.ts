// perry-test: run-timeout=100
const line = (name: string, f: () => any): void => { try { console.log(name, "|", f()); } catch (e) { console.log(name, "| throws", (e as Error).name); } };
let reads = 0;
const flip = (o: any): any => { reads = 0; Object.defineProperty(o, "toJSON", { configurable: true, get() { reads++; return reads % 2 ? undefined : () => "second"; } }); return o; };
const forms: [string, (v: any) => any][] = [
  ["root", (v) => JSON.stringify(v)], ["root indent", (v) => JSON.stringify(v, null, 1)], ["member", (v) => JSON.stringify({ v })], ["member indent", (v) => JSON.stringify({ v }, null, 1)],
  ["element", (v) => JSON.stringify([v])], ["function", (v) => JSON.stringify({ v }, (_, x) => x)], ["list", (v) => JSON.stringify({ v }, ["v"])],
];
for (const [kind, make] of [["object", () => ({ a: 1 })], ["array", () => [1, 2]], ["empty array", () => []], ["map", () => new Map()], ["array of objects", () => [{ x: 1 }]]] as [string, () => any][])
  for (const [form, f] of forms) line(kind + " once, " + form, () => f(flip(make())) + " " + reads);
const no = (): any => ({ toJSON() { return undefined; } });
const list = (): any => { const a: any = [1]; a.toJSON = () => undefined; return a; };
const yes = (x: any): any => ({ toJSON() { return x; } });
const rows = (f: (i: number) => any): string => JSON.stringify([f(0), f(1), f(2)]);
line("first out", () => rows((i) => ({ a: i ? no() : { x: 1 }, b: i })));
line("first primitive, then out", () => rows((i) => ({ a: i ? no() : null, b: i, c: "s" })));
line("all out", () => rows((i) => ({ a: i ? no() : null, b: i > 1 ? list() : null })));
line("middle out", () => rows((i) => ({ a: i, b: i % 2 ? list() : [i], c: i })));
line("out, then undefined", () => rows((i) => ({ a: i ? no() : 1, b: i ? undefined : 1, c: i })));
line("called, then a function", () => rows((i) => ({ a: i ? yes([1, { y: no() }]) : 1, b: i ? () => 1 : 1, c: i })));
line("called, then a symbol", () => rows((i) => ({ a: i ? yes(null) : 1, b: i ? Symbol("s") : 1, c: i })));
line("result is a row", () => rows((i) => ({ a: yes({ a: yes(i), b: [no(), no()] }), b: i })));
line("deletes a sibling", () => rows((i) => { const o: any = { a: 1, b: { x: 1 }, c: 3 }; o.b = i ? { toJSON() { delete o.c; return 2; } } : { x: 1 }; return o; }));
line("a getter of the row deletes the first", () => rows((i) => { const o: any = { a: { x: 1 }, b: 2 }; Object.defineProperty(o, "toJSON", { enumerable: false, configurable: true, get() { delete o.a; return undefined; } }); return o; }));
line("strings", () => rows((i) => ({ "": i ? no() : { x: 1 }, "{": i, ",": "," })));
line("nested arrays", () => rows((i) => ({ a: [[i], [no()], []], b: [new Date(0), new Map(), /x/, new Uint8Array(1), Object(1), Object("s")] })));
class Rows extends Array { toJSON() { return "rows"; } }
line("array class", () => rows((i) => ({ a: i ? new Rows() : [1], b: i })));
line("array prototype", () => { const a: any = [1]; Object.setPrototypeOf(a, { toJSON: () => "linked" }); return rows((i) => ({ a: i ? a : [1], b: i })); });
line("grown array", () => { const a: any[] = []; const keep = { a, b: 1 }; for (let i = 0; i < 40; i++) a.push(i); return JSON.stringify([keep, keep]); });
line("frozen", () => rows((i) => Object.freeze({ a: Object.freeze([i]), b: Object.freeze({ i }) })));
line("Object.prototype", () => { (Object.prototype as any).toJSON = function (this: any) { return Array.isArray(this) ? "array" : this; }; const r = rows((i) => ({ a: [i], b: { i } })); delete (Object.prototype as any).toJSON; return r + rows((i) => ({ a: [i], b: { i } })); });
line("BigInt gives Object.prototype a toJSON", () => {
  (BigInt.prototype as any).toJSON = function () { return "big"; };
  const r = rows((i) => ({ a: { i }, b: 1n, c: { i }, d: [i] }));
  delete (BigInt.prototype as any).toJSON;
  return r;
});
line("circular row", () => rows((i) => { const o: any = { a: i, b: null }; if (i) o.b = o; return o; }));
line("deep", () => rows((i) => ({ a: { b: { c: { d: [{ e: [{ f: i }] }] } } }, g: { "2": 1, "1": 2, x: undefined, y: () => 1 } })));
