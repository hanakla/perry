// perry-test: run-timeout=100
// ns for one method call on a receiver whose type is not proven: longer collections, and receivers that no direct step takes.
const N = 100000;
const pick = (x: any): any => x;
function map_foreach_1000(): any { const m = pick(new Map(Array.from({ length: 1000 }, (_, i) => i).map((i) => [i, i]))), f = (v: any) => v; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.forEach(f); } return t; }
function map_foreach_this_0(): any { const m = pick(new Map()), f = (v: any) => v, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
function map_foreach_this_1000(): any { const m = pick(new Map(Array.from({ length: 1000 }, (_, i) => i).map((i) => [i, i]))), f = (v: any) => v, o = {}; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.forEach(f, o); } return t; }
function set_foreach_1000(): any { const m = pick(new Set(Array.from({ length: 1000 }, (_, i) => i))), f = (v: any) => v; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.forEach(f); } return t; }
function set_foreach_this_0(): any { const m = pick(new Set()), f = (v: any) => v, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
function set_foreach_this_1000(): any { const m = pick(new Set(Array.from({ length: 1000 }, (_, i) => i))), f = (v: any) => v, o = {}; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.forEach(f, o); } return t; }
function array_foreach_1000(): any { const m = pick(Array.from({ length: 1000 }, (_, i) => i)), f = (v: any) => v; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.forEach(f); } return t; }
function array_foreach_this_0(): any { const m = pick([]), f = (v: any) => v, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
function array_foreach_this_1000(): any { const m = pick(Array.from({ length: 1000 }, (_, i) => i)), f = (v: any) => v, o = {}; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.forEach(f, o); } return t; }
function array_map_this_0(): any { const m = pick([]), f = (v: any) => v > 1e9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.map(f, o); } return t; }
function array_map_this_1000(): any { const m = pick(Array.from({ length: 1000 }, (_, i) => i)), f = (v: any) => v > 1e9, o = {}; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.map(f, o); } return t; }
function array_filter_this_0(): any { const m = pick([]), f = (v: any) => v > 1e9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.filter(f, o); } return t; }
function array_filter_this_1000(): any { const m = pick(Array.from({ length: 1000 }, (_, i) => i)), f = (v: any) => v > 1e9, o = {}; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.filter(f, o); } return t; }
function array_some_this_0(): any { const m = pick([]), f = (v: any) => v > 1e9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.some(f, o); } return t; }
function array_some_this_1000(): any { const m = pick(Array.from({ length: 1000 }, (_, i) => i)), f = (v: any) => v > 1e9, o = {}; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.some(f, o); } return t; }
function array_find_this_0(): any { const m = pick([]), f = (v: any) => v > 1e9, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.find(f, o); } return t; }
function array_find_this_1000(): any { const m = pick(Array.from({ length: 1000 }, (_, i) => i)), f = (v: any) => v > 1e9, o = {}; let t: any = 0; for (let i = 0; i < N / 200; i++) { t = m.find(f, o); } return t; }
function miss_object_method(): any { const m = pick({ n: 1, run(x: any) { return x; } }); let t: any = 0; for (let i = 0; i < N; i++) { t = m.run(1); } return t; }
function miss_object_inherited(): any { const m = pick({ n: 1 }); let t: any = 0; for (let i = 0; i < N; i++) { t = m.hasOwnProperty("n"); } return t; }
function miss_object_to_string(): any { const m = pick({ n: 1 }); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function miss_class_method(): any { class C { n = 1; run(x: any) { return x; } } const m = pick(new C()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.run(1); } return t; }
function miss_class_foreach(): any { class C { n = 1; forEach(f: any, o: any) { return f; } } const m = pick(new C()), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, m); } return t; }
function miss_class_keys(): any { class C { n = 1; keys() { return 1; } } const m = pick(new C()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.keys(); } return t; }
function miss_sub_map_foreach(): any { class M extends Map {} const m = pick(new M()), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, 1); } return t; }
function miss_sub_array_foreach(): any { class A extends Array {} const m = pick(new A()), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, 1); } return t; }
function miss_noted_map_values(): any { const m = pick(new Map()); m.note = 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.values(); } return t; }
function miss_noted_array_foreach(): any { const m = pick([]), f = () => 1; m.note = 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, 1); } return t; }
function miss_proxy_keys(): any { const m = pick(new Proxy({ keys: () => 1 }, {})); let t: any = 0; for (let i = 0; i < N; i++) { t = m.keys(); } return t; }
function miss_function_member(): any { const g: any = () => 1; g.run = (x: any) => x; const m = pick(g); let t: any = 0; for (let i = 0; i < N; i++) { t = m.run(1); } return t; }
function string_slice(): any { const m = pick("abcdef"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.slice(1, 3); } return t; }
function string_to_upper(): any { const m = pick("abc"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toUpperCase(); } return t; }
function string_split_limit_locale(): any { const m = pick("abc"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toLocaleUpperCase(); } return t; }
function number_to_fixed(): any { const m = pick(1.5); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toFixed(1); } return t; }
function typed_array_foreach_this_4(): any { const m = pick(new Float64Array(4)), f = (v: any) => v, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
function typed_array_fill(): any { const m = pick(new Float64Array(4)); let t: any = 0; for (let i = 0; i < N; i++) { t = m.fill(1); } return t; }
function uint8_array_slice(): any { const m = pick(new Uint8Array(4)); let t: any = 0; for (let i = 0; i < N; i++) { t = m.slice(1, 2); } return t; }
function buffer_index_of(): any { const m = pick(Buffer.from("abc")); let t: any = 0; for (let i = 0; i < N; i++) { t = m.indexOf(98); } return t; }
function regexp_test(): any { const m = pick(/b/); let t: any = 0; for (let i = 0; i < N; i++) { t = m.test("abc"); } return t; }
function error_to_string(): any { const m = pick(new Error("x")); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function promise_has_own(): any { const m = pick(Promise.resolve(1)); let t: any = 0; for (let i = 0; i < N; i++) { t = m.hasOwnProperty("x"); } return t; }
function array_has_own(): any { const m = pick([1, 2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.hasOwnProperty(0); } return t; }
function array_unknown_name(): any { const m = pick([1, 2]); let t: any = 0; for (let i = 0; i < N / 200; i++) { try { m.nope(); } catch { t = i; } } return t; }
const rows: [string, () => any][] = [["array_has_own", array_has_own], ["array_unknown_name_1000", array_unknown_name], ["map_foreach_1000", map_foreach_1000], ["map_foreach_this_0", map_foreach_this_0], ["map_foreach_this_1000", map_foreach_this_1000], ["set_foreach_1000", set_foreach_1000], ["set_foreach_this_0", set_foreach_this_0], ["set_foreach_this_1000", set_foreach_this_1000], ["array_foreach_1000", array_foreach_1000], ["array_foreach_this_0", array_foreach_this_0], ["array_foreach_this_1000", array_foreach_this_1000], ["array_map_this_0", array_map_this_0], ["array_map_this_1000", array_map_this_1000], ["array_filter_this_0", array_filter_this_0], ["array_filter_this_1000", array_filter_this_1000], ["array_some_this_0", array_some_this_0], ["array_some_this_1000", array_some_this_1000], ["array_find_this_0", array_find_this_0], ["array_find_this_1000", array_find_this_1000], ["miss_object_method", miss_object_method], ["miss_object_inherited", miss_object_inherited], ["miss_object_to_string", miss_object_to_string], ["miss_class_method", miss_class_method], ["miss_class_foreach", miss_class_foreach], ["miss_class_keys", miss_class_keys], ["miss_sub_map_foreach", miss_sub_map_foreach], ["miss_sub_array_foreach", miss_sub_array_foreach], ["miss_noted_map_values", miss_noted_map_values], ["miss_noted_array_foreach", miss_noted_array_foreach], ["miss_proxy_keys", miss_proxy_keys], ["miss_function_member", miss_function_member], ["string_slice", string_slice], ["string_to_upper", string_to_upper], ["string_split_limit_locale", string_split_limit_locale], ["number_to_fixed", number_to_fixed], ["typed_array_foreach_this_4", typed_array_foreach_this_4], ["typed_array_fill", typed_array_fill], ["uint8_array_slice", uint8_array_slice], ["buffer_index_of", buffer_index_of], ["regexp_test", regexp_test], ["error_to_string", error_to_string], ["promise_has_own", promise_has_own]];
const best: Record<string, number> = {};
let sink: any = 0;
for (let r = 0; r < 2; r++) for (const [name, run] of rows) {
  const t = performance.now();
  sink = run();
  const d = (performance.now() - t) * 1e6 / (name.endsWith("_1000") ? N / 200 : N);
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink === "x") console.log("sink", 0);
