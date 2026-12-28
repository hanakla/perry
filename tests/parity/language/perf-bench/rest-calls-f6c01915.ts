// perry-test: run-timeout=100
// ns for one call of a built-in that collects its arguments, and of its neighbours; one function per row.
const N = 100000;
const pick = (x: any): any => x;
function loop_only(): any {  let t: any = 0; for (let i = 0; i < N; i++) { t = i; } return t; }
function math_max_value(): any { const f = pick(Math.max); let t: any = 0; for (let i = 0; i < N; i++) { t = f(i, 2); } return t; }
function math_max_member(): any { const m = pick(Math); let t: any = 0; for (let i = 0; i < N; i++) { t = m.max(i, 2); } return t; }
function from_char_code_value(): any { const f = pick(String.fromCharCode); let t: any = 0; for (let i = 0; i < N; i++) { t = f(65); } return t; }
function from_char_code_member(): any { const m = pick(String); let t: any = 0; for (let i = 0; i < N; i++) { t = m.fromCharCode(65); } return t; }
function array_push_1(): any { const m = pick([]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.push(i); if ((i & 1023) === 1023) m.length = 0; } return t; }
function array_push_6(): any { const m = pick([]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.push(i, 1, 2, 3, 4, 5); if ((i & 255) === 255) m.length = 0; } return t; }
function array_concat_1(): any { const m = pick([1, 2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.concat(3); } return t; }
function array_concat_3(): any { const m = pick([1, 2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.concat(3, 4, 5); } return t; }
function array_unshift(): any { const m = pick([]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.unshift(i); if ((i & 15) === 15) m.length = 0; } return t; }
function array_splice(): any { const m = pick([1, 2, 3]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.splice(1, 0); } return t; }
function array_slice(): any { const m = pick([1, 2, 3]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.slice(1); } return t; }
function string_concat_1(): any { const m = pick("ab"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.concat("c"); } return t; }
function string_concat_3(): any { const m = pick("ab"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.concat("c", "d", "e"); } return t; }
function string_normalize_extra(): any { const m = pick("ab"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.normalize("NFC", 0); } return t; }
function string_trim_extra(): any { const m = pick(" ab "); let t: any = 0; for (let i = 0; i < N; i++) { t = m.trim(0); } return t; }
function string_is_well_formed(): any { const m = pick("ab"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.isWellFormed(); } return t; }
function string_at_extra(): any { const m = pick("ab"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.at(0, 0); } return t; }
function string_pad_end_extra(): any { const m = pick("abc"); let t: any = 0; for (let i = 0; i < N; i++) { t = m.padEnd(5, "-", 0); } return t; }
function set_union(): any { const m = pick(new Set([1])), o = new Set([2]); let t: any = 0; for (let i = 0; i < N; i++) { t = m.union(o); } return t; }
function call_of_rest(): any { const f = pick((...a: any[]) => a.length); let t: any = 0; for (let i = 0; i < N; i++) { t = f(1, 2); } return t; }
function object_assign_value(): any { const f = pick(Object.assign), o = {}, p = { a: 1 }; let t: any = 0; for (let i = 0; i < N; i++) { t = f(o, p); } return t; }
const rows: [string, () => any][] = [["loop_only", loop_only], ["math_max_value", math_max_value], ["math_max_member", math_max_member], ["from_char_code_value", from_char_code_value], ["from_char_code_member", from_char_code_member], ["array_push_1", array_push_1], ["array_push_6", array_push_6], ["array_concat_1", array_concat_1], ["array_concat_3", array_concat_3], ["array_unshift", array_unshift], ["array_splice", array_splice], ["array_slice", array_slice], ["string_concat_1", string_concat_1], ["string_concat_3", string_concat_3], ["string_normalize_extra", string_normalize_extra], ["string_trim_extra", string_trim_extra], ["string_is_well_formed", string_is_well_formed], ["string_at_extra", string_at_extra], ["string_pad_end_extra", string_pad_end_extra], ["set_union", set_union], ["call_of_rest", call_of_rest], ["object_assign_value", object_assign_value]];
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
