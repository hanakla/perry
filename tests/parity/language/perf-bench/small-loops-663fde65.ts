// perry-test: run-timeout=100
// ns for one loop over a small collection, and per element of a spread: plain, subclassed, and with an unrelated own key.
class SubMap extends Map<number, number> {}
class SubSet extends Set<number> {}
const pairs = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [i, i + 1]);
const numbers = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const noted = <T extends object>(c: T): T => { (c as any).note = 1; return c; };
const LOOPS = 100000;
let sink = 0;
function mapOf(m: Map<number, number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const [k, v] of m) t += k + v; sink += t; }
function mapValues(m: Map<number, number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const v of m.values()) t += v; sink += t; }
function setOf(s: Set<number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const v of s) t += v; sink += t; }
function setValues(s: Set<number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const v of s.values()) t += v; sink += t; }
function mapSpread(m: Map<number, number>, n: number): void { for (let r = 0; r < n; r++) sink += [...m].length; }
function setSpread(s: Set<number>, n: number): void { for (let r = 0; r < n; r++) sink += [...s].length; }
const maps: Record<string, (n: number) => Map<number, number>> = { plain: (n) => new Map(pairs(n)), sub: (n) => new SubMap(pairs(n)), note: (n) => noted(new Map(pairs(n))) };
const sets: Record<string, (n: number) => Set<number>> = { plain: (n) => new Set(numbers(n)), sub: (n) => new SubSet(numbers(n)), note: (n) => noted(new Set(numbers(n))) };
const rows: [string, number, () => void][] = [];
for (const kind of ["plain", "sub", "note"]) {
  for (const size of [0, 4]) {
    const m = maps[kind](size), s = sets[kind](size);
    rows.push([`map-of-${size}-${kind}`, LOOPS, () => mapOf(m, LOOPS)], [`map-values-${size}-${kind}`, LOOPS, () => mapValues(m, LOOPS)]);
    rows.push([`set-of-${size}-${kind}`, LOOPS, () => setOf(s, LOOPS)], [`set-values-${size}-${kind}`, LOOPS, () => setValues(s, LOOPS)]);
  }
  const m = maps[kind](1000), s = sets[kind](1000);
  rows.push([`map-spread-1000-${kind}`, 200000, () => mapSpread(m, 200)], [`set-spread-1000-${kind}`, 200000, () => setSpread(s, 200)]);
}
const best: Record<string, number> = {};
for (let r = 0; r < 7; r++) for (const [name, count, run] of rows) {
  const t = performance.now(); run(); const d = (performance.now() - t) * 1e6 / count;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink < 0) console.log("sink", sink);
