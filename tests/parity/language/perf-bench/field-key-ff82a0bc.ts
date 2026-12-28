// perry-test: run-timeout=100
// Time of a class field that is declared a string, as a property key.
const N = 2000; let sink = 0;
class Item { name: string; missing: string; constructor(name: string) { this.name = name; this.missing = "no " + name; } read(from: any): number { return from[this.name]; } }
class Point { alpha = 1; beta = 2; gamma = 3; delta = 4; }
const items = ["alpha", "beta", "gamma", "delta"].map((name) => new Item(name)); const errors: any[] = items.map((item) => ({ message: item.name }));
const o: any = { alpha: 1, beta: 2, gamma: 3, delta: 4 }, d: any = { alpha: 1, beta: 2, gamma: 3, delta: 4 }, list: any = [1, 2, 3], p: any = new Point(), big: any = {};
const r: Record<string, number> = { alpha: 1, beta: 2, gamma: 3, delta: 4 };
for (let i = 0; i < 300; i++) big["key" + i] = i; for (const item of items) big[item.name] = 1;
const cases: [string, () => number][] = [
  ["field key, read, found", () => { let t = 0; for (let i = 0; i < N; i++) { t += o[items[i & 3].name]; } return t; }],
  ["field key, read, absent", () => { let t = 0; for (let i = 0; i < N; i++) { if (o[items[i & 3].missing] === undefined) t++; } return t; }],
  ["field key, read of a Record", () => { let t = 0; for (let i = 0; i < N; i++) { t += r[items[i & 3].name]; } return t; }],
  ["field key, read of an array", () => { let t = 0; for (let i = 0; i < N; i++) { if (list[items[i & 3].name] === undefined) t++; } return t; }],
  ["field key, read of a class instance", () => { let t = 0; for (let i = 0; i < N; i++) { t += p[items[i & 3].name]; } return t; }],
  ["field key, read of a large object", () => { let t = 0; for (let i = 0; i < N; i++) { t += big[items[i & 3].name]; } return t; }],
  ["field key, delete and write", () => { let t = 0; for (let i = 0; i < N; i++) { delete d[items[i & 3].name]; d[items[i & 3].name] = i; } return t; }],
  ["field key, delete of an absent key", () => { let t = 0; for (let i = 0; i < N; i++) { if (delete d[items[i & 3].missing]) t++; } return t; }],
  ["message key, read", () => { let t = 0; for (let i = 0; i < N; i++) { t += o[errors[i & 3].message]; } return t; }],
  ["this.field key, read", () => { let t = 0; for (let i = 0; i < N; i++) { t += items[i & 3].read(o); } return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(40) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
