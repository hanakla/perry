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
const nums = [1, 2, 3] as [number, number, number];
const set = new Set([1, 2, 3]);
const own = { *[Symbol.iterator](): Generator<number> { yield 1; yield 2; yield 3; } };
const holey: any = [1, , 3];
measure("f(...set)", N, () => { const f: any = (a: number, b: number, c: number): number => a + b + c; let t = 0; for (let i = 0; i < N; i++) t += f(...set); return t; });
measure("f(...iterable)", N, () => { const f: any = (a: number, b: number, c: number): number => a + b + c; let t = 0; for (let i = 0; i < N; i++) t += f(...own); return t; });
measure("f(...holey)", N, () => { const f: any = (a: any, b: any, c: any): number => a + c; let t = 0; for (let i = 0; i < N; i++) t += f(...holey); return t; });
measure("f(...nums), rest parameter", N, () => { const f = (...r: number[]): number => r.length; let t = 0; for (let i = 0; i < N; i++) t += f(...nums); return t; });
measure("f(...nums), one of two functions", N, () => { const f = sink > 0 ? (a: number, b: number, c: number): number => a + b + c : (a: number, b: number, c: number): number => a - b - c; let t = 0; for (let i = 0; i < N; i++) t += f(...nums); return t; });
measure("f(1, 2, 3)", N, () => { const f = (a: number, b: number, c: number): number => a + b + c; let t = 0; for (let i = 0; i < N; i++) t += f(i, 2, 3); return t; });
if (sink === 0.5) console.log(sink);
export {};
