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
// The receiver starts with r elements and takes a(n) once or many times.
const fresh = (r: number, a: any[], n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) { const l: any[] = []; for (let k = 0; k < r; k++) l.push(k); l.push(...a); t += l.length; } return t; };
const many = (a: any[], n: number) => (): number => { const l: any[] = []; for (let i = 0; i < n; i++) l.push(...a); return l.length; };
const more = (a: any[], n: number) => (): number => { const l: any[] = []; for (let i = 0; i < n; i++) l.push(...a, i); return l.length; };
const lead = (a: any[], n: number) => (): number => { const l: any[] = []; for (let i = 0; i < n; i++) l.push(i, ...a); return l.length; };
const both = (a: any[], b: any[], n: number) => (): number => { const l: any[] = []; for (let i = 0; i < n; i++) l.push(...a, ...b); return l.length; };
const reused: any[] = [];
const reset = (a: any[], n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) { reused.length = 0; reused.push(...a); t += reused.length; } return t; };
const times = (n: number): number => (n >= 1000 ? 20 : 500);
for (const n of [0, 1, 3, 8, 30, 1000]) measure(`list.push(...a(${n})), many times`, times(n), many(numbers(n), times(n)));
for (const [r, n] of [[0, 3], [3, 3], [30, 3], [3, 30], [0, 1000], [30, 1000]]) measure(`list(${r}).push(...a(${n})), once`, times(n), fresh(r, numbers(n), times(n)));
for (const n of [3, 30, 1000]) measure(`emptied list.push(...a(${n}))`, times(n), reset(numbers(n), times(n)));
measure("objects: list.push(...a(30))", 500, many(objects(30), 500));
measure("mixed: list.push(...a(3))", 500, many(mixed(3), 500));
measure("mixed: list.push(...a(1000))", 20, many(mixed(1000), 20));
measure("list.push(...a(3), x)", 500, more(numbers(3), 500));
measure("list.push(x, ...a(3))", 500, lead(numbers(3), 500));
measure("list.push(...a(3), ...b(3))", 500, both(numbers(3), numbers(3), 500));
measure("list.push(...a(30), ...b(3))", 500, both(numbers(30), numbers(3), 500));
if (sink === 0.5) console.log(sink);
export {};
