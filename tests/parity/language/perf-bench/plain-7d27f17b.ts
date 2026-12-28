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
  ["{...o}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...objs[i] }; t += o.x + o.y; } return t; }],
  ["{z: 1, ...o}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { z: 1, ...objs[i] }; t += o.x + o.z; } return t; }],
  ["{x: 0, y: 0, ...o}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { x: 0, y: 0, ...objs[i] }; t += o.x + o.y; } return t; }],
  ["{...10 keys, ...o}", () => { let t = 0; for (let i = 0; i < N; i++) { const o = { ...wide[i], ...objs[i] }; t += o.x + o.y; } return t; }],
  ["{a: 1, ...(c && {b: 2})}", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { a: 1, ...(i % 2 === 0 && { b: 2 }) }; t += o.a; } return t; }],
];
for (const [name, f] of forms) {
  for (let r = 0; r < 200; r++) sink += f();
  let best = 1e9; const end = performance.now() + 350;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(34) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
