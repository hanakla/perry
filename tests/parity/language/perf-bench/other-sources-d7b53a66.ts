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
const text = "abc";
const bytes = new Uint8Array([1, 2, 3]);
const holey: any[] = [1, , 3];
const own = { *[Symbol.iterator](): Generator<number> { yield 1; yield 2; yield 3; } };
class Stack extends Array<number> {}
const nums = [1, 2, 3];
const thousand = Array.from({ length: 1000 }, (_, i) => i);
measure("list.push(...set)", N, () => { const a: any[] = []; for (let i = 0; i < N; i++) a.push(...set); return a.length; });
measure("list.push(...string)", N, () => { const a: any[] = []; for (let i = 0; i < N; i++) a.push(...text); return a.length; });
measure("list.push(...Uint8Array)", N, () => { const a: any[] = []; for (let i = 0; i < N; i++) a.push(...bytes); return a.length; });
measure("list.push(...iterable)", N, () => { const a: any[] = []; for (let i = 0; i < N; i++) a.push(...own); return a.length; });
measure("list.push(...holey)", N, () => { const a: any[] = []; for (let i = 0; i < N; i++) a.push(...holey); return a.length; });
measure("list.push(...[])", N, () => { const a: any[] = []; const none: any[] = []; for (let i = 0; i < N; i++) a.push(...none); return a.length; });
measure("subclass.push(...nums)", N, () => { const a = new Stack(); for (let i = 0; i < N; i++) a.push(...nums); return a.length; });
measure("list.push(...1000 numbers)", 20, () => { const a: any[] = []; for (let i = 0; i < 20; i++) a.push(...thousand); return a.length; });
measure("list.push(1, 2, 3)", N, () => { const a: any[] = []; for (let i = 0; i < N; i++) a.push(i, 2, 3); return a.length; });
if (sink === 0.5) console.log(sink);
export {};
