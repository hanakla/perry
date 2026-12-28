// perry-test: run-timeout=100
// ns for one method call on a receiver whose type is not proven; one function per row, so that no row shares a site.
const N = 400000;
const pick = (x: any): any => x;
class Holder { n = 0; forEach(g: any) { this.n += g(); } }
function loop_only(): any { let t = 0; for (let i = 0; i < N; i++) { t += i & 1; } return t; }
function map_foreach_0(): any { const m = new Map(), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function set_foreach_0(): any { const s = new Set(), f = () => 1; for (let i = 0; i < N; i++) { s.forEach(f); } return s.size; }
function map_foreach_4(): any { const m = new Map([[1, 1], [2, 2], [3, 3], [4, 4]]); let t = 0; const f = (v: any) => { t += v; }; for (let i = 0; i < N; i++) { m.forEach(f); } return t; }
function set_foreach_4(): any { const s = new Set([1, 2, 3, 4]); let t = 0; const f = (v: any) => { t += v; }; for (let i = 0; i < N; i++) { s.forEach(f); } return t; }
function map_foreach_new_arrow_4(): any { const m = new Map([[1, 1], [2, 2], [3, 3], [4, 4]]); let t = 0; for (let i = 0; i < N; i++) { m.forEach((v: any) => { t += v; }); } return t; }
function map_foreach_this_0(): any { const m = new Map(), f = () => 1, o = {}; for (let i = 0; i < N; i++) { m.forEach(f, o); } return m.size; }
function set_foreach_this_0(): any { const s = new Set(), f = () => 1, o = {}; for (let i = 0; i < N; i++) { s.forEach(f, o); } return s.size; }
function any_map_foreach_0(): any { const m = pick(new Map()), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function any_set_foreach_0(): any { const m = pick(new Set()), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function any_array_foreach_0(): any { const m = pick([]), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.length; }
function any_array_foreach_this_0(): any { const m = pick([]), f = () => 1, o = {}; for (let i = 0; i < N; i++) { m.forEach(f, o); } return m.length; }
function any_array_foreach_4(): any { const m = pick([1, 2, 3, 4]); let t = 0; const f = (v: any) => { t += v; }; for (let i = 0; i < N; i++) { m.forEach(f); } return t; }
function typed_map_foreach_0(): any { const m = new Map<number, number>(), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function typed_set_foreach_0(): any { const s = new Set<number>(), f = () => 1; for (let i = 0; i < N; i++) { s.forEach(f); } return s.size; }
function class_foreach(): any { const m = pick(new Holder()), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.n; }
function object_foreach(): any { const m = pick({ n: 0, forEach(g: any) { this.n += g(); } }), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.n; }
function map_get(): any { const m = new Map([[1, 1]]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.get(1); } return t; }
function map_has(): any { const m = new Map([[1, 1]]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.has(1); } return t; }
function map_set(): any { const m = new Map([[1, 1]]); for (let i = 0; i < N; i++) { m.set(1, i); } return m.size; }
function map_delete(): any { const m = new Map([[1, 1]]); for (let i = 0; i < N; i++) { m.delete(2); } return m.size; }
function map_clear(): any { const m = new Map(); for (let i = 0; i < N; i++) { m.clear(); } return m.size; }
function map_size(): any { const m = new Map([[1, 1]]); let t = 0; for (let i = 0; i < N; i++) { t += m.size; } return t; }
function map_keys(): any { const m = new Map(); let t: any = 0; for (let i = 0; i < N; i++) { t = m.keys(); } return t; }
function map_entries(): any { const m = new Map(); let t: any = 0; for (let i = 0; i < N; i++) { t = m.entries(); } return t; }
function set_add(): any { const s = new Set([1]); for (let i = 0; i < N; i++) { s.add(1); } return s.size; }
function set_has(): any { const s = new Set([1]); let t: any = 0; for (let i = 0; i < N; i++) { t = s.has(1); } return t; }
const rows: [string, () => any][] = [["loop_only", loop_only], ["map_foreach_0", map_foreach_0], ["set_foreach_0", set_foreach_0], ["map_foreach_4", map_foreach_4], ["set_foreach_4", set_foreach_4], ["map_foreach_new_arrow_4", map_foreach_new_arrow_4], ["map_foreach_this_0", map_foreach_this_0], ["set_foreach_this_0", set_foreach_this_0], ["any_map_foreach_0", any_map_foreach_0], ["any_set_foreach_0", any_set_foreach_0], ["any_array_foreach_0", any_array_foreach_0], ["any_array_foreach_this_0", any_array_foreach_this_0], ["any_array_foreach_4", any_array_foreach_4], ["typed_map_foreach_0", typed_map_foreach_0], ["typed_set_foreach_0", typed_set_foreach_0], ["class_foreach", class_foreach], ["object_foreach", object_foreach], ["map_get", map_get], ["map_has", map_has], ["map_set", map_set], ["map_delete", map_delete], ["map_clear", map_clear], ["map_size", map_size], ["map_keys", map_keys], ["map_entries", map_entries], ["set_add", set_add], ["set_has", set_has]];
const best: Record<string, number> = {};
let sink: any = 0;
for (let r = 0; r < 7; r++) for (const [name, run] of rows) {
  const t = performance.now();
  sink = run();
  const d = (performance.now() - t) * 1e6 / N;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink === "x") console.log("sink", 0);
