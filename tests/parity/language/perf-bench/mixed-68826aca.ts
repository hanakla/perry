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
const kinds: [string, (n: number) => any[]][] = [
  ["mixed", (n) => Array.from({ length: n }, (_, i) => (i % 3 === 0 ? i : i % 3 === 1 ? "s" + i : { i }))],
  ["numbers and strings", (n) => Array.from({ length: n }, (_, i) => (i % 2 === 0 ? i : "s" + i))],
  ["numbers and objects", (n) => Array.from({ length: n }, (_, i) => (i % 2 === 0 ? i : { i }))],
  ["strings", (n) => Array.from({ length: n }, (_, i) => "s" + i)],
  ["objects", (n) => Array.from({ length: n }, (_, i) => ({ i }))],
];
const last = (a: any[], n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += [...a, i].length; return t; };
const first = (a: any[], n: number) => (): number => { let t = 0; for (let i = 0; i < n; i++) t += [i, ...a].length; return t; };
for (const [kind, make] of kinds) for (const n of [3, 30, 1000]) {
  const count = n >= 1000 ? 50 : 500;
  measure(`${kind}: [...a(${n}), x]`, count, last(make(n), count));
  measure(`${kind}: [x, ...a(${n})]`, count, first(make(n), count));
}
if (sink === 0.5) console.log(sink);
export {};
