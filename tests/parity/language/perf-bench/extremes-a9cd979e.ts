// perry-test: run-timeout=100
// The largest, smallest and last element, with each kind of loop bound.
const N = 1000;
const nums: number[] = Array.from({ length: N }, (_, i) => ((i * 7919) % 1009) * 0.5);
const rising: number[] = Array.from({ length: N }, (_, i) => i * 0.5);
const parsed = JSON.parse(JSON.stringify({ nums }));
function maxConst(a: number[]): number { let m = -Infinity; for (let i = 0; i < N; i++) if (a[i] > m) m = a[i]; return m; }
function maxLocal(a: number[], n: number): number { let m = -Infinity; for (let i = 0; i < n; i++) if (a[i] > m) m = a[i]; return m; }
function maxLength(a: number[]): number { let m = -Infinity; for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; }
function maxOf(a: number[]): number { let m = -Infinity; for (const n of a) if (n > m) m = n; return m; }
function maxMath(a: number[]): number { let m = -Infinity; for (let i = 0; i < N; i++) m = Math.max(m, a[i]); return m; }
function maxAny(a: any): any { let m: any = -Infinity; for (let i = 0; i < N; i++) if (a[i] > m) m = a[i]; return m; }
function minFirst(a: number[]): number { let m = a[0]; for (let i = 1; i < N; i++) if (a[i] < m) m = a[i]; return m; }
function range(a: number[]): number { let low = Infinity, high = -Infinity; for (let i = 0; i < N; i++) { if (a[i] < low) low = a[i]; if (a[i] > high) high = a[i]; } return high - low; }
function last(a: number[]): number { let v = 0; for (let i = 0; i < N; i++) v = a[i]; return v; }
function indexOfMax(a: number[]): number { let m = -Infinity, at = -1; for (let i = 0; i < N; i++) if (a[i] > m) { m = a[i]; at = i; } return at; }
const cases: [string, () => any][] = [
  ["max to a constant", () => maxConst(nums)],
  ["max to a constant, rising", () => maxConst(rising)],
  ["max to a parameter", () => maxLocal(nums, N)],
  ["max to a.length", () => maxLength(nums)],
  ["max for-of", () => maxOf(nums)],
  ["max Math.max", () => maxMath(nums)],
  ["max any", () => maxAny(parsed.nums)],
  ["min from a[0]", () => minFirst(nums)],
  ["min and max", () => range(nums)],
  ["last", () => last(nums)],
  ["index of max", () => indexOfMax(nums)],
];
let sink = 0;
for (const [name, f] of cases) {
  for (let i = 0; i < 300; i++) sink += Number(f());
  let best = 1e9;
  for (let r = 0; r < 12; r++) {
    const t = performance.now();
    for (let i = 0; i < 200; i++) sink += Number(f());
    best = Math.min(best, ((performance.now() - t) / 200) * 1e6 / N);
  }
  console.log(name.padEnd(30) + best.toFixed(2));
}
console.log("sink " + (sink === 0.5));
