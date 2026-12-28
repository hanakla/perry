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
const short = [1, 2, 3];
const long = Array.from({ length: 1000 }, (_, i) => i);
const objects = Array.from({ length: 1000 }, (_, i) => ({ i }));
const loop = (f: () => any[]) => (): number => { let t = 0; for (let i = 0; i < N; i++) t += f().length; return t; };
const grow = (n: number) => (): number => { let a: any[] = []; for (let i = 0; i < n; i++) a = [...a, i]; return a.length; };
measure("[...set, 1]", N, loop(() => [...set, 1]));
measure("[...string, 1]", N, loop(() => [...text, 1]));
measure("[...Uint8Array, 1]", N, loop(() => [...bytes, 1]));
measure("[...iterable, 1]", N, loop(() => [...own, 1]));
measure("[...holey, 1]", N, loop(() => [...holey, 1]));
measure("[1, 2, 3]", N, loop(() => [sink & 1, 2, 3]));
measure("[...1000 numbers, ...3 numbers]", 50, () => { let t = 0; for (let i = 0; i < 50; i++) t += [...long, ...short].length; return t; });
measure("[...1000 objects, 1]", 50, () => { let t = 0; for (let i = 0; i < 50; i++) t += [...objects, 1].length; return t; });
measure("[1, ...1000 numbers]", 50, () => { let t = 0; for (let i = 0; i < 50; i++) t += [1, ...long].length; return t; });
measure("a = [...a, x], 1000 times", 1000, grow(1000));
if (sink === 0.5) console.log(sink);
export {};
