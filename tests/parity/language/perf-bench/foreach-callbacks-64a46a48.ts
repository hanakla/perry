// perry-test: run-timeout=100
// ns per forEach over 0 and 4 entries, and ns per entry over 1,000. Every callback adds to a sum that is read at the end.
const map = (n: number): Map<number, number> => new Map(Array.from({ length: n }, (_, i): [number, number] => [i, i + 1]));
const set = (n: number): Set<number> => new Set(Array.from({ length: n }, (_, i) => i));
class Counter { total = 0; add(v: number): void { this.total += v; } }
const counter = new Counter();
let sum = 0;
const arrow = (v: number): void => { sum += v; };
function withThis(this: Counter, v: number): void { this.total += v; }
const bound = counter.add.bind(counter);
const callbacks: [string, (c: any) => void][] = [
  ["arrow", (c) => c.forEach(arrow)], ["this", (c) => c.forEach(withThis, counter)], ["bound", (c) => c.forEach(bound)],
];
const rows: [string, number, () => void][] = [];
for (const n of [0, 4, 1000]) {
  const calls = n === 1000 ? 100 : 50000;
  for (const [kind, collection] of [["map", map(n)], ["set", set(n)]] as [string, any][]) {
    for (const [name, run] of callbacks) {
      rows.push([`${kind}_${name}_${n}`, n === 1000 ? calls * n : calls, () => { for (let i = 0; i < calls; i++) run(collection); }]);
    }
  }
}
const best: Record<string, number> = {};
for (let r = 0; r < 9; r++) for (const [name, count, run] of rows) {
  const t = performance.now();
  run();
  const d = (performance.now() - t) * 1e6 / count;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sum + counter.total === 0.5) console.log("sink", 0);
