// perry-test: run-timeout=100
// Time of the forms that used the element type of an array literal as a proof.
const N = 2000; let sink = 0;
const cases: [string, () => number][] = [
  ["names[i] + text", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) t += (a[i & 3] + "x").length; return t; }],
  ["text + names[i]", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) t += ("x" + a[i & 3]).length; return t; }],
  ["names[i].length", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) t += a[i & 3].length; return t; }],
  ["names[i] === text", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) if (a[i & 3] === "beta") t++; return t; }],
  ["names[i] === names[j]", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) if (a[i & 3] === a[(i + 1) & 3]) t++; return t; }],
];
function pick(list: string[], at: number): string { return list[at]; }
function total(list: number[]): number { let s = 0; for (let i = 0; i < list.length; i++) s += list[i]; return s; }
function lengths(list: string[]): number { let s = 0; for (let i = 0; i < list.length; i++) s += list[i].length; return s; }
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(40) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
