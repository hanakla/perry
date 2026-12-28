// perry-test: run-timeout=100
const N = 2000; let sink = 0;
type P = { x: number; y: number };
const objs: P[] = []; const mixed: any[] = []; const named: any[] = []; const wide: any[] = [];
for (let i = 0; i < N; i++) {
  objs.push({ x: i, y: i + 1 });
  named.push({ x: i, name: "n" + i, child: { i } });
  wide.push({ x: i, b: 1, c: 2, d: 3, e: 4, f: 5, g: 6, h: 7, i: 8, j: 9 });
  mixed.push(i % 3 === 0 ? { x: i, y: 1 } : i % 3 === 1 ? { y: 1, x: i } : { x: i, q: 1 });
}
const eight: any[] = [];
for (let i = 0; i < N; i++) {
  const o: any = i % 8 === 0 ? { x: i, y: 1 } : i % 8 === 1 ? { y: 1, x: i } : i % 8 === 2 ? { x: i, a: 1 } : i % 8 === 3 ? { a: 1, x: i }
    : i % 8 === 4 ? { x: i, b: 1 } : i % 8 === 5 ? { b: 1, x: i } : i % 8 === 6 ? { x: i, c: 1, d: 2 } : { x: i };
  eight.push(o);
}
class Item { x: number; y = 1; constructor(x: number) { this.x = x; } }
const items: any[] = []; const added: any[] = []; const states: any[] = [];
for (let i = 0; i < N; i++) {
  items.push(new Item(i));
  const o: any = {}; o.x = i; o.y = 1; added.push(o);
  states.push({ user: null, items: [], loading: false, error: null, page: i, filter: "all" });
}
const literals: any[] = [{}, { retries: 1, verbose: true }, { retries: 1, host: "h", port: 2, path: "/" },
  { host: "h", port: 2, path: "/", query: "", hash: "", auth: null, timeout: 1, agent: null }];
const grown = [0, 1, 2, 4, 8, 12, 16, 20].map((n) => { const o: any = {}; for (let i = 0; i < n; i++) o["key" + i] = i; return o; });
const forms: [string, () => number][] = [
  ["8 layouts, z", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { ...eight[i], z: 1 }; t += o.x + o.z; } return t; }],
  ["class instance, z", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { ...items[i], z: 1 }; t += o.x + o.z; } return t; }],
  ["keys added to {}, z", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { ...added[i], z: 1 }; t += o.x + o.z; } return t; }],
  ["state, 2 changed", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { ...states[i], loading: true, page: i }; t += o.page; } return t; }],
  ["x, ...a, y, ...b", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { q: 0, ...objs[i], r: 1, ...objs[N - 1 - i] }; t += o.x + o.r; } return t; }],
  ["kept copy", () => { const all: any[] = []; for (let i = 0; i < N; i++) all.push({ ...objs[i], z: i }); return all.length; }],
];
literals.forEach((s, k) => forms.push([`defaults, literal of ${[0, 2, 4, 8][k]}`, () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { retries: 3, verbose: false, ...s }; t += o.retries; } return t; }]));
grown.forEach((s, k) => forms.push([`defaults, ${[0, 1, 2, 4, 8, 12, 16, 20][k]} keys added`, () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { retries: 3, verbose: false, ...s }; t += o.retries; } return t; }]));
for (const n of [12, 16, 20]) {
  const o: any = {};
  for (let i = 0; i < n; i++) o["k" + i] = i;
  forms.push([`{a, b, ...${n} keys}`, () => { let t = 0; for (let i = 0; i < N; i++) { const c: any = { a: 1, b: 2, ...o }; t += c.a; } return t; }]);
  forms.push([`{c, d, ...${n} keys}`, () => { let t = 0; for (let i = 0; i < N; i++) { const e: any = { c: 1, d: 2, ...o }; t += e.c; } return t; }]);
}
for (const [name, f] of forms) {
  for (let r = 0; r < 20; r++) sink += f();
  let best = 1e9; const end = performance.now() + 200;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(34) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
