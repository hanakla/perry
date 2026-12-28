// perry-test: run-timeout=100
// Ordinary loops, each with declared types and with `any`.
type Point = { x: number; y: number };
type Vec3 = [number, number, number];
class Particle {
  x: number;
  v: number;
  constructor(x: number, v: number) {
    this.x = x;
    this.v = v;
  }
  step(dt: number): number {
    this.x += this.v * dt;
    return this.x;
  }
}
const N = 1000;
const nums: number[] = Array.from({ length: N }, (_, i) => i * 0.5);
const points: Point[] = nums.map((n, i) => ({ x: n, y: i }));
const vecs: Vec3[] = nums.map((n, i) => [n, i, i + 1]);
const words: string[] = nums.map((_, i) => "w" + (i % 10));
const particles: Particle[] = nums.map((n) => new Particle(n, 0.001));
const bytes = new Uint8Array(N).fill(3);
const floats = new Float64Array(N).fill(1.5);
const text = "abcdefghij".repeat(N / 10);
const parsed = JSON.parse(JSON.stringify({ nums, points, vecs, words }));
const twice = (n: number): number => n * 2;

function sumTyped(a: number[]): number { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; }
function sumAny(a: any): any { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; }
function sumOf(a: number[]): number { let t = 0; for (const n of a) t += n; return t; }
function maxTyped(a: number[]): number { let m = -Infinity; for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; }
function maxAny(a: any): any { let m: any = -Infinity; for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; }
function mask(a: number[]): number { let t = 0; for (let i = 0; i < N; i++) t += a[i & 7]; return t; }
function bytesTyped(a: Uint8Array): number { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; }
function bytesAny(a: any): any { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; }
function floatsTyped(a: Float64Array): number { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; }
function charsTyped(s: string): number { let t = 0; for (let i = 0; i < s.length; i++) if (s[i] === "a") t++; return t; }
function charsAny(s: any): number { let t = 0; for (let i = 0; i < s.length; i++) if (s[i] === "a") t++; return t; }
function codes(s: string): number { let t = 0; for (let i = 0; i < s.length; i++) t += s.charCodeAt(i); return t; }
function callTyped(a: number[], f: (n: number) => number): number { let t = 0; for (let i = 0; i < a.length; i++) t += f(a[i]); return t; }
function callAny(a: any, f: any): any { let t = 0; for (let i = 0; i < a.length; i++) t += f(a[i]); return t; }
function pointsTyped(a: Point[]): number { let t = 0; for (const p of a) t += p.x * p.y; return t; }
function pointsAny(a: any): any { let t = 0; for (const p of a) t += p.x * p.y; return t; }
function patternTyped(a: Point[]): number { let t = 0; for (const { x, y } of a) t += x * y; return t; }
function vecsTyped(a: Vec3[]): number { let t = 0; for (const [x, y, z] of a) t += x + y + z; return t; }
function vecsIndex(a: Vec3[]): number { let t = 0; for (let i = 0; i < a.length; i++) { const p = a[i]; t += p[0] + p[1] + p[2]; } return t; }
function stepAll(a: Particle[]): number { let t = 0; for (const p of a) t += p.step(0.1); return t; }
function count(a: string[]): number { const m = new Map<string, number>(); for (const w of a) m.set(w, (m.get(w) ?? 0) + 1); return m.size; }
function equal(a: string[]): number { let t = 0; for (let i = 0; i < a.length; i++) if (a[i] === "w3") t++; return t; }
function scale(a: number[], out: number[]): number { for (let i = 0; i < a.length; i++) out[i] = a[i] * 2; return out[N - 1]; }
function nested(a: number[]): number { let t = 0; for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) t += a[i * 31 + j] * a[j]; return t; }

const out: number[] = new Array(N).fill(0);
const cases: [string, () => any][] = [
  ["sum number[]", () => sumTyped(nums)],
  ["sum any", () => sumAny(parsed.nums)],
  ["sum for-of number[]", () => sumOf(nums)],
  ["max number[]", () => maxTyped(nums)],
  ["max any", () => maxAny(parsed.nums)],
  ["a[i & 7] number[]", () => mask(nums)],
  ["sum Uint8Array", () => bytesTyped(bytes)],
  ["sum any that is a Uint8Array", () => bytesAny(bytes)],
  ["sum Float64Array", () => floatsTyped(floats)],
  ["s[i] === string", () => charsTyped(text)],
  ["s[i] === any", () => charsAny(text)],
  ["charCodeAt string", () => codes(text)],
  ["f(a[i]) number[]", () => callTyped(nums, twice)],
  ["f(a[i]) any", () => callAny(parsed.nums, twice)],
  ["for-of p.x * p.y", () => pointsTyped(points)],
  ["for-of p.x * p.y any", () => pointsAny(parsed.points)],
  ["for-of {x, y}", () => patternTyped(points)],
  ["for-of [x, y, z]", () => vecsTyped(vecs)],
  ["p[0] + p[1] + p[2]", () => vecsIndex(vecs)],
  ["method call", () => stepAll(particles)],
  ["Map count", () => count(words)],
  ["string ===", () => equal(words)],
  ["out[i] = a[i] * 2", () => scale(nums, out)],
  ["nested product", () => nested(nums)],
  ["map", () => nums.map(twice).length],
  ["filter", () => nums.filter((n) => n > 100).length],
  ["reduce", () => nums.reduce((t, n) => t + n, 0)],
  ["forEach", () => { let t = 0; nums.forEach((n) => { t += n; }); return t; }],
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
