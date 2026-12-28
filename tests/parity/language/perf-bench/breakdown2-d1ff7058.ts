// perry-test: run-timeout=100
// ns for one call that returns at checkpoint k of its path. "whole" rows are the real calls; every result is used.
const N = 200000;
const pick = (x: any): any => x;
let sink: any = 0;
let total = 0;
const m = pick(new Map([[1, 10], [2, 20], [3, 30], [4, 40]]));
const e = pick(new Map());
const s = pick(new Set([1, 2]));
const add = (v: any): void => { total += v; };
function keysAt(k: any): void { for (let i = 0; i < N; i++) { const r = m.keys(k); if (r !== undefined) sink = r; } }
function forEachAt(k: any): void { for (let i = 0; i < N; i++) m.forEach(add, k); }
function unionAt(k: any): void { for (let i = 0; i < N; i++) { const r = s.union(k); if (r !== undefined) sink = r; } }
function wholeKeys(): void { for (let i = 0; i < N; i++) sink = m.keys(); }
function wholeForEach0(): void { for (let i = 0; i < N; i++) e.forEach(add); }
function wholeForEach4(): void { for (let i = 0; i < N; i++) m.forEach(add); }
function wholeForEachThis0(): void { for (let i = 0; i < N; i++) e.forEach(add, sink); }
function wholeForEachThis4(): void { for (let i = 0; i < N; i++) m.forEach(add, sink); }
function firstKey(): void { for (let i = 0; i < N; i++) total += m.keys().next().value; }
function firstEntry(): void { for (let i = 0; i < N; i++) total += m.entries().next().value[1]; }
function stepKeys(): void { for (let i = 0; i < N; i++) { const it = m.keys(); for (let r = it.next(); !r.done; r = it.next()) total += r.value; } }
function spreadKeys(): void { for (let i = 0; i < N; i++) total += [...m.keys()].length; }
function arrayFromValues(): void { for (let i = 0; i < N; i++) total += Array.from(m.values() as any).length; }
function typedFirstKey(): void { const t = new Map<number, number>([[1, 10], [2, 20]]); for (let i = 0; i < N; i++) total += t.keys().next().value!; }
// A cache that drops its oldest entry: the usual reason to call keys().next().
function lru(): void {
  const cache = new Map<number, number>();
  for (let i = 0; i < N; i++) {
    cache.set(i, i);
    if (cache.size > 100) cache.delete(cache.keys().next().value!);
  }
  total += cache.size;
}
function wholeUnion(): void { const o = new Set([3]); for (let i = 0; i < N; i++) sink = s.union(o); }
function wholeClear(): void { for (let i = 0; i < N; i++) { e.set(1, i); e.clear(); } }
function object4(): void { for (let i = 0; i < N; i++) sink = { a: i, b: 0, c: 1, d: 0 }; }
const rows: [string, () => void][] = [
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k): [string, () => void] => [`keys_cp${String(k).padStart(2, "0")}`, () => keysAt(k)]),
  ...[1, 2, 3, 4, 5, 6, 20, 21, 22, 23, 24].map((k): [string, () => void] => [`foreach_cp${String(k).padStart(2, "0")}`, () => forEachAt(k)]),
  ...[6, 30, 31, 32].map((k): [string, () => void] => [`union_cp${String(k).padStart(2, "0")}`, () => unionAt(k)]),
  ["whole_keys", wholeKeys], ["whole_foreach_0", wholeForEach0], ["whole_foreach_4", wholeForEach4],
  ["whole_foreach_this_0", wholeForEachThis0], ["whole_foreach_this_4", wholeForEachThis4], ["whole_union", wholeUnion],
  ["set_and_clear", wholeClear], ["first_key", firstKey], ["first_entry", firstEntry], ["step_4_keys", stepKeys], ["spread_4_keys", spreadKeys],
  ["array_from_4_values", arrayFromValues], ["typed_first_key", typedFirstKey], ["lru_step", lru], ["object_of_4_fields", object4],
];
const best: Record<string, number> = {};
for (let r = 0; r < 9; r++) for (const [name, run] of rows) {
  const t = performance.now();
  try { run(); } catch { continue; }
  const d = (performance.now() - t) * 1e6 / N;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink === "x" || total === 0.5) console.log("sink", 0);
