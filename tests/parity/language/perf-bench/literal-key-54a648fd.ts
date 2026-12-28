// perry-test: run-timeout=100
// Time of an element of an array literal as a property key.
const N = 2000; let sink = 0;
const o: any = { alpha: 1, beta: 2, gamma: 3, delta: 4 }, d: any = { alpha: 1, beta: 2, gamma: 3, delta: 4 };
const m: string[] = ["alpha", "beta", "gamma", "delta"];
const cases: [string, () => number][] = [
  ["local literal, read", () => { const w: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) t += o[w[i & 3]]; return t; }],
  ["local literal, read, absent", () => { const w: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; const e: any = {}; for (let i = 0; i < N; i++) if (e[w[i & 3]] === undefined) t++; return t; }],
  ["local literal, delete and write", () => { const w: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) { delete d[w[i & 3]]; d[w[i & 3]] = i; } return t; }],
  ["module literal, read", () => { let t = 0; for (let i = 0; i < N; i++) t += o[m[i & 3]]; return t; }],
  ["module literal, read, absent", () => { let t = 0; const e: any = {}; for (let i = 0; i < N; i++) if (e[m[i & 3]] === undefined) t++; return t; }],
  ["module literal, delete and write", () => { let t = 0; for (let i = 0; i < N; i++) { delete d[m[i & 3]]; d[m[i & 3]] = i; } return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(40) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
