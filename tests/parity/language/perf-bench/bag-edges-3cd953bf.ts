// perry-test: run-timeout=100
// The added properties that a copy by position must not get wrong, on one line for the report.
const out: string[] = [];
const show = (o: any): string => Reflect.ownKeys(o).map((k) => String(k) + "=" + String(o[k])).join();
const kinds: [string, () => any][] = [["Error", () => new Error("m")], ["Date", () => new Date(0)], ["Map", () => new Map()], ["Set", () => new Set()], ["Promise", () => Promise.resolve()]];
for (const [kind, make] of kinds) {
  const variants: [string, (o: any) => void][] = [
    ["none", () => {}],
    ["message", (o) => { o.message = "changed"; o.a = 1; }],
    ["stack", (o) => { o.stack = "changed"; o.a = 1; }],
    ["defined message", (o) => { Object.defineProperty(o, "message", { value: "shown", enumerable: true, configurable: true, writable: true }); }],
    ["deleted message", (o) => { delete o.message; o.message = "again"; o.a = 1; }],
    ["deleted", (o) => { o.a = 1; o.b = 2; o.c = 3; delete o.b; o.b = 4; }],
    ["many", (o) => { for (let i = 0; i < 40; i++) o["k" + i] = i; }],
    ["indices", (o) => { o[3] = 1; o.x = 2; o[1] = 3; }],
    ["frozen", (o) => { o.a = 1; Object.freeze(o); }],
    ["symbol getter", (o) => { o.a = 1; Object.defineProperty(o, Symbol("g"), { enumerable: true, get() { return this === o; } }); }],
    ["string getter", (o) => { o.a = 1; Object.defineProperty(o, "g", { enumerable: true, get() { return this === o; } }); }],
    ["surrogate", (o) => { o["\ud800"] = 1; o.a = 2; }],
  ];
  for (const [name, change] of variants) {
    const o = make(); change(o);
    const setters: any = { seen: 0, set a(v: any) { this.seen++; delete o.b; delete o.x; } };
    out.push([kind, name, show({ ...o }), show({ z: 0, ...o }), show(Object.assign({ x: 9 }, o)), show(Object.assign(setters, o)), show(Object.assign([], o))].join("|"));
  }
}
let hash = 0; const text = out.join("\n"); for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
for (const line of out) console.log(line);
console.log(out.length, hash);
