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
const forms: [string, () => number][] = [
  ["literal, no spread", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { x: objs[i].x, y: objs[i].y, z: 1 }; t += o.x + o.z; } return t; }],
  ["{...o}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...objs[i] }; t += o.x + o.y; } return t; }],
  ["{...o, z: 1}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...objs[i], z: 1 }; t += o.x + o.z; } return t; }],
  ["{...o, x: i}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...objs[i], x: i }; t += o.x + o.y; } return t; }],
  ["{...o, z: 1, w: i, v: \"s\"}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...objs[i], z: 1, w: i, v: "s" }; t += o.x + o.z; } return t; }],
  ["{...o, p: object}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...objs[i], p: objs[N - 1 - i] }; t += o.x + o.p.y; } return t; }],
  ["{...o, f: closure}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...objs[i], f: () => i }; t += o.x + o.f(); } return t; }],
  ["{...strings and objects, z: 1}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...named[i], z: 1 }; t += o.x + o.z; } return t; }],
  ["{...10 keys, z: 1}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...wide[i], z: 1 }; t += o.x + o.z; } return t; }],
  ["{...3 layouts, z: 1}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...mixed[i], z: 1 }; t += o.x + o.z; } return t; }],
  ["{z: 1, ...o}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { z: 1, ...objs[i] }; t += o.x + o.z; } return t; }],
  ["{...a, ...b, z: 1}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...objs[i], ...objs[N - 1 - i], z: 1 }; t += o.x + o.z; } return t; }],
  ["{x: 0, y: 0, ...o}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { x: 0, y: 0, ...objs[i] }; t += o.x + o.y; } return t; }],
  ["{...10 keys, ...o}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...wide[i], ...objs[i] }; t += o.x + o.y; } return t; }],
  ["{a: 1, ...(c && {b: 2})}", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { a: 1, ...(i % 2 === 0 && { b: 2 }) }; t += o.a; } return t; }],
  ["{...o, [key]: i}", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { ...objs[i], [i % 2 ? "k" : "l"]: i }; t += o.x; } return t; }],
];
for (const [name, f] of forms) {
  for (let r = 0; r < 200; r++) sink += f();
  let best = 1e9; const end = performance.now() + 350;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(34) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
