// perry-test: run-timeout=100
// forEach over small collections, in ns per call, and with callbacks that need the general call, in ns per element.
class SubMap extends Map<number, number> {}
class Counter { total = 0; add(v: number): void { this.total += v; } }
const map = (n: number): Map<number, number> => new Map(Array.from({ length: n }, (_, i): [number, number] => [i, i + 1]));
const set = (n: number): Set<number> => new Set(Array.from({ length: n }, (_, i) => i));
const CALLS = 100000, ROUNDS = 100, SIZE = 1000;
let sink = 0;
const arrow = (v: number): void => { sink += v; };
const rows: [string, number, () => void][] = [];
for (const n of [0, 1, 4]) {
  const m = map(n), s = set(n), sub = new SubMap(map(n));
  rows.push([`map-${n}`, CALLS, () => { for (let i = 0; i < CALLS; i++) m.forEach(arrow); }]);
  rows.push([`set-${n}`, CALLS, () => { for (let i = 0; i < CALLS; i++) s.forEach(arrow); }]);
  rows.push([`map-sub-${n}`, CALLS, () => { for (let i = 0; i < CALLS; i++) sub.forEach(arrow); }]);
}
const big = map(SIZE), bigSet = set(SIZE), counter = new Counter();
const bound = counter.add.bind(counter);
function withThis(this: Counter, v: number): void { this.total += v; }
const rest = (...a: any[]): void => { sink += a[0]; };
const padded = (v: number, k: number, m: any, extra?: number): void => { sink += extra === undefined ? v : 0; };
const proxy = new Proxy(arrow, {});
const callbacks: [string, (m: any) => void][] = [
  ["arrow", (c) => c.forEach(arrow)], ["bound", (c) => c.forEach(bound)], ["thisArg", (c) => c.forEach(withThis, counter)],
  ["method-thisArg", (c) => c.forEach(counter.add, counter)], ["rest", (c) => c.forEach(rest)], ["padded", (c) => c.forEach(padded)],
  ["builtin", (c) => c.forEach(Math.abs)], ["proxy", (c) => c.forEach(proxy)],
];
for (const [name, run] of callbacks) {
  rows.push([`map-${name}`, ROUNDS * SIZE, () => { for (let i = 0; i < ROUNDS; i++) run(big); }]);
  rows.push([`set-${name}`, ROUNDS * SIZE, () => { for (let i = 0; i < ROUNDS; i++) run(bigSet); }]);
}
const best: Record<string, number> = {};
for (let r = 0; r < 7; r++) for (const [name, count, run] of rows) {
  const t = performance.now(); run(); const d = (performance.now() - t) * 1e6 / count;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink + counter.total < 0) console.log("sink", sink);
