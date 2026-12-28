// perry-test: run-timeout=100
let sink = 0;
function measure(name: string, count: number, run: () => number): void {
  for (let r = 0; r < 30; r++) sink += run();
  let best = 1e18;
  const end = performance.now() + 250;
  while (performance.now() < end) {
    const start = performance.now();
    for (let r = 0; r < 5; r++) sink += run();
    best = Math.min(best, ((performance.now() - start) * 1e6) / 5 / count);
  }
  console.log(name, best.toFixed(1), "ns");
}
const N = 500;
const set = new Set([1, 2, 3]);
const bytes = new Uint8Array([1, 2, 3]);
const own = { *[Symbol.iterator](): Generator<number> { yield 1; yield 2; yield 3; } };
const holey: any[] = [1, , 3];
const loop = (f: () => number) => (): number => { let t = 0; for (let i = 0; i < N; i++) t += f(); return t === t ? t : 0; };
measure("Math.max(...set)", N, loop(() => Math.max(...set)));
measure("Math.max(...Uint8Array)", N, loop(() => Math.max(...bytes)));
measure("Math.max(...iterable)", N, loop(() => Math.max(...own)));
measure("Math.max(...holey)", N, loop(() => Math.max(...holey)));
measure("Math.max(...[])", N, loop(() => (Math.max(...([] as number[])) === -Infinity ? 1 : 0)));
if (sink === 0.5) console.log(sink);
export {};
