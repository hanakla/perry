// perry-test: run-timeout=100
// ns for one method call on a receiver whose type is not proven, by a name that has no direct entry.
const N = 100000;
const pick = (x: any): any => x;
function any_map_keys(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.keys(); } return t; }
function any_map_values(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.values(); } return t; }
function any_map_entries(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.entries(); } return t; }
function any_map_clear(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.clear(); } return t; }
function any_map_foreach_this_4(): any { const m = pick(new Map([[1, 1], [2, 2], [3, 3], [4, 4]])), f = (v: any) => v, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
function any_map_size(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.size; } return t; }
function any_set_keys(): any { const m = pick(new Set([1])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.keys(); } return t; }
function any_set_values(): any { const m = pick(new Set([1])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.values(); } return t; }
function any_set_entries(): any { const m = pick(new Set([1])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.entries(); } return t; }
function any_set_clear(): any { const m = pick(new Set([1])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.clear(); } return t; }
function any_set_foreach_this_4(): any { const m = pick(new Set([1, 2, 3, 4])), f = (v: any) => v, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
function any_set_size(): any { const m = pick(new Set([1])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.size; } return t; }
function any_map_get_or_insert(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.getOrInsert(1, 2); } return t; }
function any_set_union(): any { const m = pick(new Set([1])), o = new Set([2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.union(o); } return t; }
function any_set_intersection(): any { const m = pick(new Set([1])), o = new Set([2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.intersection(o); } return t; }
function any_set_difference(): any { const m = pick(new Set([1])), o = new Set([2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.difference(o); } return t; }
function any_set_symmetricDifference(): any { const m = pick(new Set([1])), o = new Set([2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.symmetricDifference(o); } return t; }
function any_set_isSubsetOf(): any { const m = pick(new Set([1])), o = new Set([2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.isSubsetOf(o); } return t; }
function any_set_isSupersetOf(): any { const m = pick(new Set([1])), o = new Set([2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.isSupersetOf(o); } return t; }
function any_set_isDisjointFrom(): any { const m = pick(new Set([1])), o = new Set([2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.isDisjointFrom(o); } return t; }
function any_array_forEach_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
function any_array_map_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.map(f, o); } return t; }
function any_array_filter_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.filter(f, o); } return t; }
function any_array_some_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.some(f, o); } return t; }
function any_array_every_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.every(f, o); } return t; }
function any_array_find_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.find(f, o); } return t; }
function any_array_findIndex_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.findIndex(f, o); } return t; }
function any_array_findLast_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.findLast(f, o); } return t; }
function any_array_findLastIndex_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.findLastIndex(f, o); } return t; }
function any_array_flatMap_this_4(): any { const m = pick([1, 2, 3, 4]), f = (v: any) => v > 9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.flatMap(f, o); } return t; }
function noted_map_foreach(): any { const m = pick(new Map()), f = () => 1; m.note = 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function noted_map_keys(): any { const m = pick(new Map()); m.note = 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.keys(); } return t; }
function sub_map_keys(): any { class M extends Map {} const m = pick(new M()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.keys(); } return t; }
function buffer_slice(): any { const m = pick(Buffer.from("ab")); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function date_get_time(): any { const m = pick(new Date(0)); let t: any = 0; for (let i = 0; i < N; i++) { t = m.getTime(); } return t; }
function array_reverse(): any { const m = pick([1, 2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.reverse(); } return t; }
const rows: [string, () => any][] = [["any_map_keys", any_map_keys], ["any_map_values", any_map_values], ["any_map_entries", any_map_entries], ["any_map_clear", any_map_clear], ["any_map_foreach_this_4", any_map_foreach_this_4], ["any_map_size", any_map_size], ["any_set_keys", any_set_keys], ["any_set_values", any_set_values], ["any_set_entries", any_set_entries], ["any_set_clear", any_set_clear], ["any_set_foreach_this_4", any_set_foreach_this_4], ["any_set_size", any_set_size], ["any_map_get_or_insert", any_map_get_or_insert], ["any_set_union", any_set_union], ["any_set_intersection", any_set_intersection], ["any_set_difference", any_set_difference], ["any_set_symmetricDifference", any_set_symmetricDifference], ["any_set_isSubsetOf", any_set_isSubsetOf], ["any_set_isSupersetOf", any_set_isSupersetOf], ["any_set_isDisjointFrom", any_set_isDisjointFrom], ["any_array_forEach_this_4", any_array_forEach_this_4], ["any_array_map_this_4", any_array_map_this_4], ["any_array_filter_this_4", any_array_filter_this_4], ["any_array_some_this_4", any_array_some_this_4], ["any_array_every_this_4", any_array_every_this_4], ["any_array_find_this_4", any_array_find_this_4], ["any_array_findIndex_this_4", any_array_findIndex_this_4], ["any_array_findLast_this_4", any_array_findLast_this_4], ["any_array_findLastIndex_this_4", any_array_findLastIndex_this_4], ["any_array_flatMap_this_4", any_array_flatMap_this_4], ["noted_map_foreach", noted_map_foreach], ["noted_map_keys", noted_map_keys], ["sub_map_keys", sub_map_keys], ["buffer_slice", buffer_slice], ["date_get_time", date_get_time], ["array_reverse", array_reverse]];
const best: Record<string, number> = {};
let sink: any = 0;
for (let r = 0; r < 2; r++) for (const [name, run] of rows) {
  if (name === "any_map_get_or_insert" && !("getOrInsert" in Map.prototype)) continue;
  const t = performance.now();
  sink = run();
  const d = (performance.now() - t) * 1e6 / N;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink === "x") console.log("sink", 0);
