// perry-test: run-timeout=100
// Nanoseconds for one element read of an array of numbers, by what is done with the value.
const N = 1024, TIMES = 400;
function plainSum(a: number[]) { let s = 0; for (let r = 0; r < TIMES; r++) for (let i = 0; i < a.length; i++) s += a[i]; return s; }
function plainCompare(a: number[]) { let s = 0; for (let r = 0; r < TIMES; r++) for (let i = 0; i < N; i++) if (a[i] !== undefined) s++; return s; }
function plainAbs(a: number[]) { let s = 0; for (let r = 0; r < TIMES; r++) for (let i = 0; i < N; i++) s += Math.abs(a[(i * 7) & 1023]); return s; }
function plainLocal() { const a: number[] = []; for (let i = 0; i < N; i++) a.push(i); let s = 0; for (let r = 0; r < TIMES; r++) for (let i = 0; i < N; i++) s += a[i] * 2 - 1; return s; }
// The array has no declared type after the suspension.
async function* add() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) s += a[i & 7] + 1; yield s; }
async function* mul() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) s += a[i & 7] * 3; yield s; }
async function* or() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) s += a[i & 7] | 0; yield s; }
async function* rem() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) s += a[i & 7] % 5; yield s; }
async function* less() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) if (a[i & 7] < 5) s++; yield s; }
async function* truthy() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) if (a[i & 7]) s++; yield s; }
async function* absent() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) if (a[i & 7] !== undefined) s++; yield s; }
async function* equal() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) if (a[i & 7] === a[0]) s++; yield s; }
async function* abs() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) s += Math.abs(a[i & 7]); yield s; }
async function* key(k: number) { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) { s += a[k]; k = (k + 1) & 7; } yield s; }
async function* nullish() { yield 0; const a = [1, 2, 3, 4, 5, 6, 7, 8]; let s = 0; for (let i = 0; i < N * TIMES; i++) s += a[i & 7] ?? 9; yield s; }
async function* bounded() { yield 0; const a: number[] = []; for (let i = 0; i < N; i++) a.push(i + 1); let s = 0; for (let r = 0; r < TIMES; r++) for (let i = 0; i < a.length; i++) s += a[i]; yield s; }
async function* boundedRem() { yield 0; const a: number[] = []; for (let i = 0; i < N; i++) a.push(i + 1); let s = 0; for (let r = 0; r < TIMES; r++) for (let i = 0; i < a.length; i++) s += a[i] % 5; yield s; }
function plainKey(a: number[], k: number) { let s = 0; for (let i = 0; i < N * TIMES; i++) { s += a[k]; k = (k + 1) & 1023; } return s; }
async function second(g: AsyncGenerator<number>) { await g.next(); return (await g.next()).value; }
async function time(name: string, run: () => number | Promise<number>) {
  let best = Infinity, sink = 0;
  for (let r = 0; r < 8; r++) { const start = performance.now(); sink += await run(); best = Math.min(best, performance.now() - start); }
  console.log(name, sink > 0 ? ((best * 1e6) / (N * TIMES)).toFixed(4) : "broken 0");
}
async function main() {
  const a: number[] = []; for (let i = 0; i < N; i++) a.push(i + 0.5);
  await time("plain-sum", () => plainSum(a)); await time("plain-compare", () => plainCompare(a)); await time("plain-abs", () => plainAbs(a)); await time("plain-key", () => plainKey(a, 3)); await time("plain-local", () => plainLocal());
  for (const [name, make] of [["gen-add", add], ["gen-multiply", mul], ["gen-bit-or", or], ["gen-remainder", rem], ["gen-less", less], ["gen-truthy", truthy], ["gen-undefined", absent], ["gen-equal", equal], ["gen-abs", abs], ["gen-key", () => key(3)], ["gen-nullish", nullish], ["gen-bounded-sum", bounded], ["gen-bounded-remainder", boundedRem]] as [string, () => AsyncGenerator<number>][]) await time(name, () => second(make()));
}
main();
