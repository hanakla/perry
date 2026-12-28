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
// Every pair of lengths: the operand is shorter than, as long as, or longer than what the literal holds.
const two = (a: any[], b: any[], n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += [...a, ...b].length; return t; };
const one = (a: any[], n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += [...a].length; return t; };
const last = (a: any[], n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += [...a, i].length; return t; };
const first = (a: any[], n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += [i, ...a].length; return t; };
const lead4 = (a: any[], n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += [i, 1, 2, 3, ...a].length; return t; };
const times = (n: number): number => (n >= 1000 ? 50 : 500);
for (const a of [3, 30, 1000]) for (const b of [0, 3, 30, 1000]) measure(`numbers: [...a(${a}), ...b(${b})]`, times(a + b), two(numbers(a), numbers(b), times(a + b)));
for (const [a, b] of [[30, 3], [3, 30], [30, 30]]) measure(`objects: [...a(${a}), ...b(${b})]`, 500, two(objects(a), objects(b), 500));
for (const n of [0, 1, 8, 30, 1000]) {
  measure(`[...a(${n})]`, times(n), one(numbers(n), times(n)));
  measure(`[...a(${n}), x]`, times(n), last(numbers(n), times(n)));
  measure(`[x, ...a(${n})]`, times(n), first(numbers(n), times(n)));
  measure(`[x, 1, 2, 3, ...a(${n})]`, times(n), lead4(numbers(n), times(n)));
}
measure("mixed: [...a(1000), x]", 50, last(mixed(1000), 50));
measure("mixed: [x, ...a(30)]", 500, first(mixed(30), 500));
if (sink === 0.5) console.log(sink);
export {};
