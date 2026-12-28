// perry-test: run-timeout=100
// ns for one method call on a receiver whose type is not proven, for the kinds of receiver that the other programs leave out.
const N = 100000;
const pick = (x: any): any => x;
class Base { up() { return 1; } static make() { return 1; } }
class Mid extends Base {}
class Leaf extends Mid {}
function object_holds_builtin(): any { const m = pick({ max: Math.max }); let t: any = 0; for (let i = 0; i < N; i++) { t = m.max(1, 2); } return t; }
function object_null_proto(): any { const m = pick(Object.assign(Object.create(null), { f: () => 1 })); let t: any = 0; for (let i = 0; i < N; i++) { t = m.f(); } return t; }
function object_with_own_proto(): any { const m = pick(Object.create({ f() { return 1; } })); let t: any = 0; for (let i = 0; i < N; i++) { t = m.f(); } return t; }
function object_getter_method(): any { const m = pick({ get f() { return () => 1; } }); let t: any = 0; for (let i = 0; i < N; i++) { t = m.f(); } return t; }
function instance_inherited(): any { const m = pick(new Leaf()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.up(); } return t; }
function instance_to_string(): any { const m = pick(new Leaf()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function class_static(): any { const m = pick(Leaf); let t: any = 0; for (let i = 0; i < N; i++) { t = m.make(); } return t; }
function function_call(): any { const m = pick((x: any) => x); let t: any = 0; for (let i = 0; i < N; i++) { t = m.call(null, 1); } return t; }
function function_apply(): any { const m = pick((x: any) => x), a = [1]; let t: any = 0; for (let i = 0; i < N; i++) { t = m.apply(null, a); } return t; }
function function_to_string(): any { const m = pick(Math.max); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function array_iterator_next(): any { const m = pick([1][Symbol.iterator]()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.next(); } return t; }
function map_iterator_next(): any { const m = pick(new Map([[1, 1]]).entries()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.next(); } return t; }
function generator_next(): any { const m = pick((function* () { while (true) yield 1; })()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.next(); } return t; }
function string_at_two(): any { const m = pick("abc"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.substring(0, 2); } return t; }
function number_to_string(): any { const m = pick(255); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(16); } return t; }
function bigint_to_string(): any { const m = pick(255n); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function symbol_to_string(): any { const m = pick(Symbol("s")); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
function boxed_string(): any { const m = pick(new String("abc")); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toUpperCase(); } return t; }
function weak_map_get(): any { const k = {}, m = pick(new WeakMap([[k, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.get(k); } return t; }
function weak_ref_deref(): any { const m = pick(new WeakRef({})); let t: any = 0; for (let i = 0; i < N; i++) { t = m.deref(); } return t; }
function date_to_iso(): any { const m = pick(new Date(0)); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toISOString(); } return t; }
function regexp_exec(): any { const m = pick(/b/); let t: any = 0; for (let i = 0; i < N; i++) { t = m.exec("abc"); } return t; }
function promise_then(): any { const m = pick(Promise.resolve(1)), f = () => 1; let t: any = 0; for (let i = 0; i < N / 100; i++) { t = m.then(f); } return t; }
function typed_array_index_of(): any { const m = pick(new Float64Array(4)); let t: any = 0; for (let i = 0; i < N; i++) { t = m.indexOf(9); } return t; }
function data_view_get(): any { const m = pick(new DataView(new ArrayBuffer(8))); let t: any = 0; for (let i = 0; i < N; i++) { t = m.getInt8(0); } return t; }
function search_params_get(): any { const m = pick(new URLSearchParams("a=1")); let t: any = 0; for (let i = 0; i < N; i++) { t = m.get("a"); } return t; }
function array_sort(): any { const m = pick([1, 2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.sort(); } return t; }
function array_concat(): any { const m = pick([1, 2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.concat([3]); } return t; }
function map_to_string(): any { const m = pick(new Map()); let t: any = 0; for (let i = 0; i < N; i++) { t = m.toString(); } return t; }
const rows: [string, () => any][] = [["object_holds_builtin", object_holds_builtin], ["object_null_proto", object_null_proto], ["object_with_own_proto", object_with_own_proto], ["object_getter_method", object_getter_method], ["instance_inherited", instance_inherited], ["instance_to_string", instance_to_string], ["class_static", class_static], ["function_call", function_call], ["function_apply", function_apply], ["function_to_string", function_to_string], ["array_iterator_next", array_iterator_next], ["map_iterator_next", map_iterator_next], ["generator_next", generator_next], ["string_substring", string_at_two], ["number_to_string", number_to_string], ["bigint_to_string", bigint_to_string], ["symbol_to_string", symbol_to_string], ["boxed_string", boxed_string], ["weak_map_get", weak_map_get], ["weak_ref_deref", weak_ref_deref], ["date_to_iso", date_to_iso], ["regexp_exec", regexp_exec], ["promise_then", promise_then], ["typed_array_index_of", typed_array_index_of], ["data_view_get", data_view_get], ["search_params_get", search_params_get], ["array_sort", array_sort], ["array_concat", array_concat], ["map_to_string", map_to_string]];
const best: Record<string, number> = {};
let sink: any = 0;
for (let r = 0; r < 2; r++) for (const [name, run] of rows) {
  const t = performance.now();
  sink = run();
  const d = (performance.now() - t) * 1e6 / (name === "promise_then" ? N / 100 : N);
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink === "x") console.log("sink", 0);
