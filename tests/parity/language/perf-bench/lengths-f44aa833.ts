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
  console.log(name, best.toFixed(2), "ns");
}
const numbers = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const objects = (n: number): any[] => Array.from({ length: n }, (_, i) => ({ i }));
const mixed = (n: number): any[] => Array.from({ length: n }, (_, i) => (i % 3 === 0 ? i : i % 3 === 1 ? "s" + i : { i }));
const max = (a: any, n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += Math.max(...a) > 1 ? 1 : 0; return t; };
const min = (a: any, n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += Math.min(...a) > 1 ? 1 : 0; return t; };
const lead = (a: any, n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += Math.max(0, ...a) > 1 ? 1 : 0; return t; };
const tail = (a: any, n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += Math.max(...a, 0) > 1 ? 1 : 0; return t; };
const times = (n: number): number => (n >= 1000 ? 50 : 500);
for (const n of [0, 1, 3, 8, 30, 1000, 10000]) measure(`Math.max(...a(${n}))`, times(n), max(numbers(n), times(n)));
for (const n of [0, 3, 1000]) measure(`Math.min(...a(${n}))`, times(n), min(numbers(n), times(n)));
measure("Math.max(...fractions(3))", 500, max([1.5, 2.5, 0.5], 500));
measure("Math.max(...fractions(1000))", 50, max(numbers(1000).map((v) => v + 0.5), 50));
measure("Math.max(...a(3) with NaN)", 500, max([1, NaN, 3], 500));
measure("Math.max(...strings(3))", 500, max(["1", "2", "3"], 500));
measure("Math.max(...mixed: number, string, boolean)", 500, max([1, "2", true], 500));
measure("Math.max(...string)", 500, max("123", 500));
measure("Math.max(...Float64Array(1000))", 50, max(new Float64Array(1000).fill(1.5), 50));
measure("Math.max(0, ...a(3))", 500, lead(numbers(3), 500));
measure("Math.max(...a(3), 0)", 500, tail(numbers(3), 500));
if (sink === 0.5) console.log(sink);
export {};
