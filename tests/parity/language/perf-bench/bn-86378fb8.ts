// perry-test: run-timeout=100
// ns per pattern; the best of 7.
declare const performance: { now(): number };
let sink = 0;
function time(name: string, n: number, f: (n: number) => number): void {
  let best = Infinity;
  for (let r = 0; r < 7; r++) { const t = performance.now(); sink += f(n); const d = performance.now() - t; if (d < best) best = d; }
  console.log(name.padEnd(34), (best * 1e6 / n).toFixed(2));
}
const N = 100_000;
const st = new Set<number>([1, 2, 3, 4]), st1 = new Set<number>([1]);
const sAny: any = st, mAny: any = new Map([[1, 2], [3, 4]]), mT = new Map<number, number>([[1, 2], [3, 4]]);
const aAny: any[] = [[1, 2, 3], [4, 5, 6]];
const short = "ab", long = "abcdefgh".repeat(100), wide = "é€".repeat(10), lone = "a\ud83db";
function* gen() { yield 1; yield 2; }
time("set typed 2", N, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b] = st; t += a + b; } return t; });
time("set any 2", N, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b] = sAny; t += a + b; } return t; });
time("set assign 2", N, (n) => { let t = 0, a = 0, b = 0; for (let i = 0; i < n; i++) { [a, b] = st; t += a + b; } return t; });
time("set short, quiet default", N, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b = 2] = st1; t += a + b; } return t; });
const mk = (): number => 2;
time("set short, default runs code", N, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b = mk()] = st1; t += a + b; } return t; });
time("set typed rest", N / 4, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, ...r] = st; t += a + r.length; } return t; });
time("set typed nested", N / 4, (n) => { const s = new Set<number[]>([[1, 2]]); let t = 0; for (let i = 0; i < n; i++) { const [[a, b]] = s; t += a + b; } return t; });
time("set typed captured name", N / 4, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a] = st; const f = () => a; t += f(); } return t; });
time("set member target", N / 4, (n) => { const o = { x: 0, y: 0 }; for (let i = 0; i < n; i++) { [o.x, o.y] = st; } return o.x + o.y; });
time("string short 2", N, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b] = short; t += a.length + b.length; } return t; });
time("string long 2", N / 20, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b] = long; t += a.length + b.length; } return t; });
time("string wide 2", N, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b] = wide; t += a.length + b.length; } return t; });
time("string lone surrogate", N / 4, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b] = lone; t += a.length + b.length; } return t; });
time("string typed rest", N / 4, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, ...r] = short; t += a.length + r.length; } return t; });
time("string member target", N / 4, (n) => { const o = { x: "", y: "" }; for (let i = 0; i < n; i++) { [o.x, o.y] = short; } return o.x.length; });
time("array any 2", N * 5, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b] = aAny[i & 1]; t += a + b; } return t; });
time("array any 3, defaults", N * 5, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a, b = 1, c = 2] = aAny[i & 1]; t += a + b + c; } return t; });
time("map any 1", N / 4, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a] = mAny; t += a[0]; } return t; });
time("map typed 1", N / 4, (n) => { let t = 0; for (let i = 0; i < n; i++) { const [a] = mT; t += a[0]; } return t; });
time("generator any 2", N / 4, (n) => { let t = 0; const g: any = gen; for (let i = 0; i < n; i++) { const [a, b] = g(); t += a + b; } return t; });
if (sink === 0.5) console.log(sink);
