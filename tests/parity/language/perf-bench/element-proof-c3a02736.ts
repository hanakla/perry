// perry-test: run-timeout=100
// Time of the forms that used the element type of an array literal as a proof.
const N = 2000; let sink = 0;
const cases: [string, () => number][] = [
  ["join | element, unwritten", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) t += ("[" + a[i & 3] + "]").length; return t; }],
  ["join 2 | elements, unwritten", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) t += (a[i & 3] + a[(i + 1) & 3]).length; return t; }],
  ["join | element, written", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) { a[i & 3] = "omega"; t += ("[" + a[(i + 1) & 3] + "]").length; } return t; }],
  ["Map.set and get | element", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; const m = new Map<string, number>(); for (let i = 0; i < N; i++) m.set(a[i & 3], (m.get(a[i & 3]) ?? 0) + 1); return m.size; }],
  ["Map.set and get | local from an element", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; const m = new Map<string, number>(); for (let i = 0; i < N; i++) { const k = a[i & 3]; m.set(k, (m.get(k) ?? 0) + 1); } return m.size; }],
  ["Set.add and has | element", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; const m = new Set<string>(); let t = 0; for (let i = 0; i < N; i++) { m.add(a[i & 3]); if (m.has(a[(i + 1) & 3])) t++; } return t; }],
  ["indexOf argument | element", () => { const a: string[] = ["al", "be", "ga", "de"]; const s = "alphabetagammadelta" + (sink % 1); let t = 0; for (let i = 0; i < N; i++) t += s.indexOf(a[i & 3]); return t; }],
  ["length | element", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) t += a[i & 3].length; return t; }],
  ["return an element", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) t += ("[" + pick(a, i & 3) + "]").length; return t; }],
  ["call with a number[] of 4 | unwritten", () => { const a: number[] = [1, 2, 3, 4]; let t = 0; for (let i = 0; i < N; i++) t += total(a); return t; }],
  ["call with a number[] of 4 | written", () => { const a: number[] = [1, 2, 3, 4]; let t = 0; for (let i = 0; i < N; i++) { a[i & 3] = i; t += total(a); } return t; }],
  ["call with a number[] of 200 | pushed", () => { const a: number[] = []; for (let i = 0; i < 200; i++) a.push(i); let t = 0; for (let i = 0; i < N / 50; i++) t += total(a); return t; }],
  ["call with a string[] of 4 | written", () => { const a: string[] = ["alpha", "beta", "gamma", "delta"]; let t = 0; for (let i = 0; i < N; i++) { a[i & 3] = "omega"; t += lengths(a); } return t; }],
  ["sum | number[] elements, written", () => { const a: number[] = [1, 2, 3, 4]; let t = 0; for (let i = 0; i < N; i++) { a[i & 3] = i; t += a[(i + 1) & 3] * 2; } return t; }],
  ["number[][] | written", () => { const m: number[][] = [[1, 2], [3, 4]]; let t = 0; for (let i = 0; i < N; i++) { m[i & 1][1] = i; t += m[(i + 1) & 1][i & 1] * 2; } return t; }],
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
