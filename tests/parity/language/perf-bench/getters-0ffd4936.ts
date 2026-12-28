// perry-test: run-timeout=100
const N = 2000; let sink = 0;
const objs: any[] = [];
for (let i = 0; i < N; i++) objs.push({ x: i, get y() { return this.x + 1; } });
const forms: [string, () => number][] = [
  ["{z: 1, ...o}, o has a getter", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { z: 1, ...objs[i] }; t += o.x + o.y + o.z; } return t; }],
];
for (const [name, f] of forms) {
  for (let r = 0; r < 200; r++) sink += f();
  let best = 1e9; const end = performance.now() + 350;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(34) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
