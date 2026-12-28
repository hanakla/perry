// perry-test: run-timeout=100
// ns per visited entry (per loop for an empty collection). Each row has a function of its own, so that a subclass
// does not reach the loop of a plain collection.
class SubMap extends Map<number, number> {}
class SubSet extends Set<number> {}
const pairs = (n: number): [number, number][] => Array.from({ length: n }, (_, i) => [i, i + 1]);
const numbers = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
let sink = 0;
function mapPlain(m: Map<number, number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const [k, v] of m) t += k + v; sink += t; }
function setPlain(s: Set<number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const v of s) t += v; sink += t; }
function mapSub(m: Map<number, number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const [k, v] of m) t += k + v; sink += t; }
function setSub(s: Set<number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const v of s) t += v; sink += t; }
// A plain collection and a subclass reach these two, so the loop asks the value at its entry.
function mapAsked(m: Map<number, number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const [k, v] of m) t += k + v; sink += t; }
function setAsked(s: Set<number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const v of s) t += v; sink += t; }
function mapDelete(m: Map<number, number>): void { let t = 0; for (const [k, v] of m) { t += v; if (k % 2 === 0) m.delete(k); } sink += t; }
function setDelete(s: Set<number>): void { let t = 0; for (const v of s) { t += v; if (v % 2 === 0) s.delete(v); } sink += t; }
function mapAdd(m: Map<number, number>): void { let t = 0; for (const [k, v] of m) { t += v; if (k < 500) m.set(k + 500, v); } sink += t; }
function setAdd(s: Set<number>): void { let t = 0; for (const v of s) { t += v; if (v < 500) s.add(v + 500); } sink += t; }
function mapBreak(m: Map<number, number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const [k, v] of m) { t += v; if (k === 499) break; } sink += t; }
function setBreak(s: Set<number>, n: number): void { let t = 0; for (let r = 0; r < n; r++) for (const v of s) { t += v; if (v === 499) break; } sink += t; }

const best: Record<string, number> = {};
function time(name: string, count: number, run: () => void): void {
  const t = performance.now(); run(); const d = (performance.now() - t) * 1e6 / count;
  if (!(best[name] <= d)) best[name] = d;
}
const COPIES = 50;
const plainMaps = [0, 4, 1000].map((n) => new Map(pairs(n))), plainSets = [0, 4, 1000].map((n) => new Set(numbers(n)));
const subMaps = [0, 4, 1000].map((n) => new SubMap(pairs(n))), subSets = [0, 4, 1000].map((n) => new SubSet(numbers(n)));
for (let r = 0; r < 15; r++) {
  for (const [i, n] of [0, 4, 1000].entries()) {
    const loops = n === 1000 ? 500 : 100000, count = loops * (n || 1);
    time(`map-${n}`, count, () => mapPlain(plainMaps[i], loops));
    time(`set-${n}`, count, () => setPlain(plainSets[i], loops));
    time(`map-sub-${n}`, count, () => mapSub(subMaps[i], loops));
    time(`set-sub-${n}`, count, () => setSub(subSets[i], loops));
    mapAsked(subMaps[i], 1); setAsked(subSets[i], 1);
    time(`map-asked-${n}`, count, () => mapAsked(plainMaps[i], loops));
    time(`set-asked-${n}`, count, () => setAsked(plainSets[i], loops));
  }
  const maps = Array.from({ length: COPIES }, () => new Map(pairs(1000))), sets = Array.from({ length: COPIES }, () => new Set(numbers(1000)));
  time("map-delete-1000", COPIES * 1000, () => { for (let i = 0; i < COPIES; i++) mapDelete(maps[i]); });
  time("set-delete-1000", COPIES * 1000, () => { for (let i = 0; i < COPIES; i++) setDelete(sets[i]); });
  const halfMaps = Array.from({ length: COPIES }, () => new Map(pairs(500))), halfSets = Array.from({ length: COPIES }, () => new Set(numbers(500)));
  time("map-add-1000", COPIES * 1000, () => { for (let i = 0; i < COPIES; i++) mapAdd(halfMaps[i]); });
  time("set-add-1000", COPIES * 1000, () => { for (let i = 0; i < COPIES; i++) setAdd(halfSets[i]); });
  time("map-break-500", 500 * 500, () => mapBreak(plainMaps[2], 500));
  time("set-break-500", 500 * 500, () => setBreak(plainSets[2], 500));
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink < 0) console.log("sink", sink);
