// perry-test: run-timeout=100
const N = 2000; let sink = 0; const os: { id: number }[] = [];
for (let i = 0; i < N; i++) os.push({ id: i });
const cases: [string, () => number][] = [
  ["a + String(n) + b", () => { let t = 0; for (let i = 0; i < N; i++) { const n: number = os[i].id; t += ("a" + String(n) + "b").length; } return t; }],
  ["a${String(n)}b", () => { let t = 0; for (let i = 0; i < N; i++) { const n: number = os[i].id; t += `a${String(n)}b`.length; } return t; }],
  ["a + String(o.id) + b", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a" + String(os[i].id) + "b").length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 200; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(28) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
