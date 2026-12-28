// perry-test: run-timeout=100
// ns for one loop over values(), keys() and entries() of a parameter annotated Map: plain, with an own unrelated key, and a subclass.
class SubMap extends Map<number, number> {}
const pairs = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [i, i + 1]);
const noted = <T extends object>(c: T): T => { (c as any).note = 1; return c; };
const LOOPS = 100000;
let sink = 0;
function values(m: Map<number, number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const v of m.values()) t += v; sink += t; }
function keys(m: Map<number, number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const k of m.keys()) t += k; sink += t; }
function entries(m: Map<number, number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const [k, v] of m.entries()) t += k + v; sink += t; }
const maps: Record<string, (n: number) => Map<number, number>> = { plain: (n) => new Map(pairs(n)), note: (n) => noted(new Map(pairs(n))), sub: (n) => new SubMap(pairs(n)) };
const rows: [string, number, () => void][] = [];
for (const kind of ["plain", "note", "sub"]) for (const size of [0, 4, 1000]) {
  const m = maps[kind](size), loops = size === 1000 ? 1000 : LOOPS;
  rows.push([`values-${size}-${kind}`, loops, () => values(m, loops)], [`keys-${size}-${kind}`, loops, () => keys(m, loops)], [`entries-${size}-${kind}`, loops, () => entries(m, loops)]);
}
const best: Record<string, number> = {};
for (let r = 0; r < 7; r++) for (const [name, count, run] of rows) {
  const t = performance.now(); run(); const d = (performance.now() - t) * 1e6 / count;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink < 0) console.log("sink", sink);
