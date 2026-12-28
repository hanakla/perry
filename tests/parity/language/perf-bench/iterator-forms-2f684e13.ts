// perry-test: run-timeout=100
// Opening an iterator of each form and reading two elements; ns per opening.
const N = 1000; let sink = 0;
class Counter { i = 0; next() { return { value: ++this.i, done: false }; } }
function* steps() { yield 1; yield 2; yield 3; }
const counted = () => { let i = 0; return () => ({ value: ++i, done: false }); };
const map = new Map([[1, 1], [2, 2], [3, 3]]);
const forms: [string, (i: number) => any][] = [
  ["class next", () => new Counter()],
  ["getter next", () => ({ get next() { return counted(); } })],
  ["changing shape", (i) => { const it: any = {}; it["k" + (i % 97)] = i; it.next = counted(); return it; }],
  ["generator with own key", () => { const it: any = steps(); it.other = 1; return it; }],
  ["proxy", () => new Proxy({ next: counted() } as any, {})],
  ["map iterator", () => map.values()],
];
for (const [name, create] of forms) {
  let current: any;
  const source: any = { [Symbol.iterator]() { return current; } };
  const pass = (): void => { for (let i = 0; i < N; i++) { current = create(i); const [a, b] = source; sink += a + b; } };
  for (let i = 0; i < 100; i++) pass();
  let best = 1e9; const end = performance.now() + 250;
  while (performance.now() < end) { const t = performance.now(); pass(); best = Math.min(best, ((performance.now() - t) * 1e6) / N); }
  console.log(name.padEnd(28) + best.toFixed(2));
}
if (sink === 0.5) console.log("sink", sink);
