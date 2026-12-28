// perry-test: run-timeout=100
// ns for a round of a hot loop after a wait. The declaration ran before the wait, and another case reads the constant.
function add(p: number, q: number): number { return p + q; }
const N = 4096, K = 300;
const a = new Float64Array(N);
for (let i = 0; i < N; i++) a[i] = i & 7;
const o: any = { size: 0 };
function* key(op: number): Generator<number> { switch (op) { case 0: const KEY = "size"; yield 0; for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) o[KEY] = i; yield o.size; break; default: yield o[KEY]; } }
function* call(op: number): Generator<number> { let s = 0; switch (op) { case 0: const f = add; yield 0; for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) s = f(s, a[i]); yield s; break; default: yield f(1, 2); } }
function* element(op: number): Generator<number> { let s = 0; switch (op) { case 0: const SIZES = [3, 5, 7]; yield 0; for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) s += a[i] * SIZES[1]; yield s; break; default: yield SIZES[0]; } }
function* bound(op: number): Generator<number> { let s = 0; switch (op) { case 0: const WIDTH = 64; yield 0; for (let k = 0; k < K; k++) for (let i = 0; i < 64; i++) for (let j = 0; j < WIDTH; j++) s += a[i * 64 + j]; yield s; break; default: yield WIDTH; } }
async function keyAsync(op: number): Promise<number> { switch (op) { case 0: const KEY = "size"; await null; for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) o[KEY] = i; return o.size; default: return o[KEY]; } }
async function callAsync(op: number): Promise<number> { let s = 0; switch (op) { case 0: const f = add; await null; for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) s = f(s, a[i]); return s; default: return f(1, 2); } }
async function elementAsync(op: number): Promise<number> { let s = 0; switch (op) { case 0: const SIZES = [3, 5, 7]; await null; for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) s += a[i] * SIZES[1]; return s; default: return SIZES[0]; } }
async function boundAsync(op: number): Promise<number> { let s = 0; switch (op) { case 0: const WIDTH = 64; await null; for (let k = 0; k < K; k++) for (let i = 0; i < 64; i++) for (let j = 0; j < WIDTH; j++) s += a[i * 64 + j]; return s; default: return WIDTH; } }
let sink = 0;
const report = async (name: string, run: () => any): Promise<void> => {
  let best = Infinity;
  for (let r = 0; r < 7; r++) {
    const t = performance.now();
    const result = run();
    if (result[Symbol.iterator]) { for (const v of result) sink += v; } else { sink += await result; }
    best = Math.min(best, ((performance.now() - t) * 1e6) / (K * N));
  }
  console.log(name, best.toFixed(3));
};
async function main(): Promise<void> {
  await report("generator_key", () => key(0)); await report("generator_call", () => call(0)); await report("generator_element", () => element(0)); await report("generator_bound", () => bound(0));
  await report("async_key", () => keyAsync(0)); await report("async_call", () => callAsync(0)); await report("async_element", () => elementAsync(0)); await report("async_bound", () => boundAsync(0));
  if (sink === -1) console.log("sink", 0);
}
main();
export {};
