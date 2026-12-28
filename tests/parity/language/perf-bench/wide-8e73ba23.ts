// perry-test: run-timeout=100
// Loops whose integers leave the int32 range, beside the same loops inside it.
const N = 1000;
const nums: number[] = Array.from({ length: N }, (_, i) => i);
const bytes = new Uint8Array(N).fill(7);
function sumOfProducts(n: number): number { let t = 0; for (let i = 0; i < n; i++) t += i * 3000000; return t; }
function smallProducts(n: number): number { let t = 0; for (let i = 0; i < n; i++) t += i * 3; return t; }
function modular(n: number): number { let h = 1; for (let i = 0; i < n; i++) h = (h * 1103515 + 12345) % 4294967296; return h; }
function unsigned(n: number): number { let h = 2166136261; for (let i = 0; i < n; i++) h = (h ^ (i & 255)) >>> 0; return h; }
function countdown(n: number): number { let left = 5000000000; for (let i = 0; i < n; i++) left -= 1000; return left; }
function offsets(a: number[]): number { let at = 4000000000; for (let i = 0; i < a.length; i++) at += a[i]; return at; }
function polynomial(a: Uint8Array): number { let h = 0; for (let i = 0; i < a.length; i++) h = (h * 31 + a[i]) % 1000000007; return h; }
function index(a: number[]): number { let last = -1; for (let i = 0; i < a.length; i++) if (a[i] === 999) last = i; return last; }
function pairs(a: number[]): number { let t = 0; for (let i = 0; i + 1 < a.length; i += 2) t += a[i] * a[i + 1]; return t; }
function backwards(a: number[]): number { let t = 0; for (let i = a.length - 1; i >= 0; i--) t += a[i]; return t; }
const cases: [string, () => number][] = [
  ["wide products", () => sumOfProducts(N)], ["small products", () => smallProducts(N)], ["modulo 2^32", () => modular(N)],
  ["xor >>> 0", () => unsigned(N)], ["wide countdown", () => countdown(N)], ["wide sum of number[]", () => offsets(nums)],
  ["hash of Uint8Array", () => polynomial(bytes)], ["index in number[]", () => index(nums)],
  ["pairs of number[]", () => pairs(nums)], ["number[] backwards", () => backwards(nums)],
];
let sink = 0;
for (const [name, f] of cases) {
  for (let i = 0; i < 300; i++) sink += f();
  let best = 1e9;
  for (let r = 0; r < 12; r++) {
    const t = performance.now();
    for (let i = 0; i < 300; i++) sink += f();
    best = Math.min(best, ((performance.now() - t) / 300) * 1e6 / N);
  }
  console.log(name.padEnd(24) + best.toFixed(2));
}
console.log("sink " + (sink === 0.5));
