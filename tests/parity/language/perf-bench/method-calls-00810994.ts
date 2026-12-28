// perry-test: run-timeout=100
// ns for one method call or one method read on a value whose type the compiler does not know; one function per row, so that no row shares a site.
const N = 200000;
const pick = (x: any): any => x;
class Point { n = 0; run(x: any) { return x; } forEach(g: any) { this.n += g(); } }
class SubMap extends Map<any, any> {}
function loop_only(): any {  let t: any = 0; for (let i = 0; i < N; i++) { t = i; } return t; }
function map_foreach_0(): any { const m = pick(new Map()), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function map_foreach_this_0(): any { const m = pick(new Map()), f = () => 1, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
function map_foreach_4(): any { const m = pick(new Map([[1, 1], [2, 2], [3, 3], [4, 4]])); let s = 0; const f = (v: any) => { s += v; }; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function map_foreach_1000(): any { const m = pick(new Map(Array.from({ length: 1000 }, (_, i) => [i, i]))); let s = 0; const f = (v: any) => { s += v; }; let t: any = 0; for (let i = 0; i < N / 100; i++) { t = m.forEach(f); } return t; }
function set_foreach_0(): any { const m = pick(new Set()), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function map_get(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.get(1); } return t; }
function map_get_extra(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.get(1, 0); } return t; }
function map_get_call_argument(): any { const m = pick(new Map([[1, 1]])), g = pick(() => 1); let t: any = 0; for (let i = 0; i < N; i++) { t = m.get(g()); } return t; }
function map_has(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.has(1); } return t; }
function map_set(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.set(1, i); } return t; }
function map_value_of(): any { const m = pick(new Map()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.valueOf(); } return t; }
function map_keys(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.keys(); } return t; }
function map_entries(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.entries(); } return t; }
function map_clear(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.clear(); } return t; }
function set_clear(): any { const m = pick(new Set([1])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.clear(); } return t; }
function map_iterator_next(): any { const m = pick(new Map([[1, 1]]).keys()); m.next(); m.next(); let t: any = 0; for (let i = 0; i < N; i++) { t = m.next(); } return t; }
function string_value_of(): any { const m = pick("abc"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.valueOf(); } return t; }
function string_pad_end_extra(): any { const m = pick("abc"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.padEnd(5, "-", 0); } return t; }
function string_slice(): any { const m = pick("abcdef"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.slice(1, 3); } return t; }
function string_char_code_at(): any { const m = pick("abcdef"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.charCodeAt(i & 3); } return t; }
function number_to_fixed(): any { const m = pick(1.25); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toFixed(1); } return t; }
function number_to_string(): any { const m = pick(255); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function bigint_to_string(): any { const m = pick(255n); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function date_get_time(): any { const m = pick(new Date(5)); let t: any = 0; for (let i = 0; i < N; i++) { t = m.getTime(); } return t; }
function date_value_of(): any { const m = pick(new Date(5)); let t: any = 0; for (let i = 0; i < N; i++) { t = m.valueOf(); } return t; }
function promise_then(): any { const m = pick(Promise.resolve(1)), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.then(f); } return t; }
function regexp_exec(): any { const m = pick(/b/); let t: any = 0; for (let i = 0; i < N; i++) { t = m.exec("abc"); } return t; }
function float64_index_of(): any { const m = pick(new Float64Array([1, 2, 3, 4])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.indexOf(4); } return t; }
function uint8_fill(): any { const m = pick(new Uint8Array(4)); let t: any = 0; for (let i = 0; i < N; i++) { t = m.fill(1); } return t; }
function buffer_slice(): any { const m = pick(Buffer.from("abcd")); let t: any = 0; for (let i = 0; i < N; i++) { t = m.slice(1); } return t; }
function reads_map_foreach(): any { const m = pick(new Map()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach; } return t; }
function reads_array_foreach(): any { const m = pick([]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach; } return t; }
function reads_string_slice(): any { const m = pick("abc"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.slice; } return t; }
function reads_inherited(): any { const m = pick(Object.create({ run(x: any) { return x; } })); let t: any = 0; for (let i = 0; i < N; i++) { t = m.run; } return t; }
function object_inherited(): any { const m = pick(Object.create({ run(x: any) { return x; } })); let t: any = 0; for (let i = 0; i < N; i++) { t = m.run(i); } return t; }
function object_method(): any { const m = pick({ a: 1, run(x: any) { return x; } }); let t: any = 0; for (let i = 0; i < N; i++) { t = m.run(i); } return t; }
function object_foreach(): any { const m = pick({ n: 0, forEach(g: any) { this.n += g(); } }), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function object_value_of(): any { const m = pick({ a: 1 }); let t: any = 0; for (let i = 0; i < N; i++) { t = m.valueOf(); } return t; }
function object_to_string(): any { const m = pick({ a: 1 }); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function instance_method(): any { const m = pick(new Point()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.run(i); } return t; }
function instance_foreach(): any { const m = pick(new Point()), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function own_slot_builtin(): any { const m = pick(Object.create(null)); m.valueOf = pick({}).valueOf; let t: any = 0; for (let i = 0; i < N; i++) { t = m.valueOf(); } return t; }
function array_foreach_0(): any { const m = pick([]), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function array_foreach_4(): any { const m = pick([1, 2, 3, 4]); let s = 0; const f = (v: any) => { s += v; }; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function array_foreach_this_0(): any { const m = pick([]), f = () => 1, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
function array_index_of_4(): any { const m = pick([1, 2, 3, 4]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.indexOf(4); } return t; }
function array_concat(): any { const m = pick([1, 2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.concat(3); } return t; }
function noted_map_foreach_0(): any { const m = pick(new Map()), f = () => 1; m.note = 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function sub_map_foreach_0(): any { const m = pick(new SubMap()), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function sub_map_get(): any { const m = pick(new SubMap([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.get(1); } return t; }
function proxy_method(): any { const m = pick(new Proxy({ run(x: any) { return x; } }, {})); let t: any = 0; for (let i = 0; i < N; i++) { t = m.run(i); } return t; }
function function_to_string(): any { const m = pick((x: any) => x); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function mixed_foreach(): any { const f = () => 1, all = [pick(new Map()), pick([]), pick(new Set()), pick(new Point())]; let t: any = 0; for (let i = 0; i < N; i++) { t = all[i & 3].forEach(f); } return t; }
const rows: [string, () => any, number][] = [["loop_only", loop_only, N], ["map_foreach_0", map_foreach_0, N], ["map_foreach_this_0", map_foreach_this_0, N], ["map_foreach_4", map_foreach_4, N], ["map_foreach_1000", map_foreach_1000, N / 100], ["set_foreach_0", set_foreach_0, N], ["map_get", map_get, N], ["map_get_extra", map_get_extra, N], ["map_get_call_argument", map_get_call_argument, N], ["map_has", map_has, N], ["map_set", map_set, N], ["map_value_of", map_value_of, N], ["map_keys", map_keys, N], ["map_entries", map_entries, N], ["map_clear", map_clear, N], ["set_clear", set_clear, N], ["map_iterator_next", map_iterator_next, N], ["string_value_of", string_value_of, N], ["string_pad_end_extra", string_pad_end_extra, N], ["string_slice", string_slice, N], ["string_char_code_at", string_char_code_at, N], ["number_to_fixed", number_to_fixed, N], ["number_to_string", number_to_string, N], ["bigint_to_string", bigint_to_string, N], ["date_get_time", date_get_time, N], ["date_value_of", date_value_of, N], ["promise_then", promise_then, N], ["regexp_exec", regexp_exec, N], ["float64_index_of", float64_index_of, N], ["uint8_fill", uint8_fill, N], ["buffer_slice", buffer_slice, N], ["reads_map_foreach", reads_map_foreach, N], ["reads_array_foreach", reads_array_foreach, N], ["reads_string_slice", reads_string_slice, N], ["reads_inherited", reads_inherited, N], ["object_inherited", object_inherited, N], ["object_method", object_method, N], ["object_foreach", object_foreach, N], ["object_value_of", object_value_of, N], ["object_to_string", object_to_string, N], ["instance_method", instance_method, N], ["instance_foreach", instance_foreach, N], ["own_slot_builtin", own_slot_builtin, N], ["array_foreach_0", array_foreach_0, N], ["array_foreach_4", array_foreach_4, N], ["array_foreach_this_0", array_foreach_this_0, N], ["array_index_of_4", array_index_of_4, N], ["array_concat", array_concat, N], ["noted_map_foreach_0", noted_map_foreach_0, N], ["sub_map_foreach_0", sub_map_foreach_0, N], ["sub_map_get", sub_map_get, N], ["proxy_method", proxy_method, N], ["function_to_string", function_to_string, N], ["mixed_foreach", mixed_foreach, N]];
const best: Record<string, number> = {};
let sink: any = 0;
for (let r = 0; r < 7; r++) for (const [name, run, count] of rows) {
  const t = performance.now();
  sink = run();
  const d = (performance.now() - t) * 1e6 / count;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink === "x") console.log("sink", 0);
