// perry-test: run-timeout=100
// ns for a round of a hot loop behind the declaration of the constant that it uses.
// plain: only the loop uses the constant. case: another case of the switch reads it.
// through: the loop is in the case after the declaration. closure: a closure before the declaration reads it.
// hoisted: the loop is in a function declared by the function of the constant. module: the constant is of the module.
type Item = { x: number };
function add(p: number, q: number): number { return p + q; }
const N = 4096;
const a = new Float64Array(N);
for (let i = 0; i < N; i++) a[i] = i & 7;
const items: Item[] = Array.from({ length: 256 }, () => ({ x: 0 }));
const o: any = { size: 0 };
let kept: any = null;

function keyPlain(): number { const KEY = "size"; for (let i = 0; i < N; i++) o[KEY] = i; return o.size; }
function keyCase(op: number): number { switch (op) { case 0: const KEY = "size"; for (let i = 0; i < N; i++) o[KEY] = i; return o.size; default: return o[KEY]; } }
function keyThrough(op: number): number { switch (op) { case 0: const KEY = "size"; default: for (let i = 0; i < N; i++) o[KEY] = i; return o.size; } }
function keyClosure(): number { kept = () => KEY; const KEY = "size"; for (let i = 0; i < N; i++) o[KEY] = i; return o.size; }
function keyHoisted(): number { const KEY = "size"; return run(); function run(): number { for (let i = 0; i < N; i++) o[KEY] = i; return o.size; } }
function keyModule(): number { for (let i = 0; i < N; i++) o[MODULE_KEY] = i; return o.size; }

function callPlain(): number { const f = add; let s = 0; for (let i = 0; i < N; i++) s = f(s, a[i]); return s; }
function callCase(op: number): number { switch (op) { case 0: const f = add; let s = 0; for (let i = 0; i < N; i++) s = f(s, a[i]); return s; default: return f(1, 2); } }
function callThrough(op: number): number { let s = 0; switch (op) { case 0: const f = add; default: for (let i = 0; i < N; i++) s = f(s, a[i]); return s; } }
function callClosure(): number { kept = () => f; const f = add; let s = 0; for (let i = 0; i < N; i++) s = f(s, a[i]); return s; }
function callHoisted(): number { const f = add; return run(); function run(): number { let s = 0; for (let i = 0; i < N; i++) s = f(s, a[i]); return s; } }
function callModule(): number { let s = 0; for (let i = 0; i < N; i++) s = MODULE_ADD(s, a[i]); return s; }

function elementPlain(): number { const SIZES = [3, 5, 7]; let s = 0; for (let i = 0; i < N; i++) s += a[i] * SIZES[1]; return s; }
function elementCase(op: number): number { switch (op) { case 0: const SIZES = [3, 5, 7]; let s = 0; for (let i = 0; i < N; i++) s += a[i] * SIZES[1]; return s; default: return SIZES[0]; } }
function elementThrough(op: number): number { let s = 0; switch (op) { case 0: const SIZES = [3, 5, 7]; default: for (let i = 0; i < N; i++) s += a[i] * SIZES[1]; return s; } }
function elementClosure(): number { kept = () => SIZES[0]; const SIZES = [3, 5, 7]; let s = 0; for (let i = 0; i < N; i++) s += a[i] * SIZES[1]; return s; }
function elementHoisted(): number { const SIZES = [3, 5, 7]; return run(); function run(): number { let s = 0; for (let i = 0; i < N; i++) s += a[i] * SIZES[1]; return s; } }
function elementModule(): number { let s = 0; for (let i = 0; i < N; i++) s += a[i] * MODULE_SIZES[1]; return s; }

function boundPlain(): number { const ROUNDS = 16; for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < 256; i++) { const t = items[i]; t.x = r + i; } return items[9].x; }
function boundCase(op: number): number { switch (op) { case 0: const ROUNDS = 16; for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < 256; i++) { const t = items[i]; t.x = r + i; } return items[9].x; default: return ROUNDS; } }
function boundThrough(op: number): number { switch (op) { case 0: const ROUNDS = 16; default: for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < 256; i++) { const t = items[i]; t.x = r + i; } return items[9].x; } }
function boundClosure(): number { kept = () => ROUNDS; const ROUNDS = 16; for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < 256; i++) { const t = items[i]; t.x = r + i; } return items[9].x; }
function boundHoisted(): number { const ROUNDS = 16; return run(); function run(): number { for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < 256; i++) { const t = items[i]; t.x = r + i; } return items[9].x; } }

function nestedPlain(): number { const WIDTH = 64; let s = 0; for (let i = 0; i < 64; i++) { for (let j = 0; j < WIDTH; j++) { s += a[i * 64 + j]; } } return s; }
function nestedCase(op: number): number { switch (op) { case 0: const WIDTH = 64; let s = 0; for (let i = 0; i < 64; i++) { for (let j = 0; j < WIDTH; j++) { s += a[i * 64 + j]; } } return s; default: return WIDTH; } }
function nestedThrough(op: number): number { let s = 0; switch (op) { case 0: const WIDTH = 64; default: for (let i = 0; i < 64; i++) { for (let j = 0; j < WIDTH; j++) { s += a[i * 64 + j]; } } return s; } }
function nestedClosure(): number { kept = () => WIDTH; const WIDTH = 64; let s = 0; for (let i = 0; i < 64; i++) { for (let j = 0; j < WIDTH; j++) { s += a[i * 64 + j]; } } return s; }

const early: string[] = [];
for (const run of [keyModule, callModule, elementModule]) { try { run(); } catch (e) { early.push((e as Error).name); } }
const MODULE_KEY = "size";
const MODULE_ADD = add;
const MODULE_SIZES = [3, 5, 7];

const forms: [string, () => number][] = [
  ["key_plain", keyPlain], ["key_case", () => keyCase(0)], ["key_through", () => keyThrough(0)], ["key_closure", keyClosure], ["key_hoisted", keyHoisted], ["key_module", keyModule],
  ["call_plain", callPlain], ["call_case", () => callCase(0)], ["call_through", () => callThrough(0)], ["call_closure", callClosure], ["call_hoisted", callHoisted], ["call_module", callModule],
  ["element_plain", elementPlain], ["element_case", () => elementCase(0)], ["element_through", () => elementThrough(0)], ["element_closure", elementClosure], ["element_hoisted", elementHoisted], ["element_module", elementModule],
  ["bound_plain", boundPlain], ["bound_case", () => boundCase(0)], ["bound_through", () => boundThrough(0)], ["bound_closure", boundClosure], ["bound_hoisted", boundHoisted],
  ["nested_plain", nestedPlain], ["nested_case", () => nestedCase(0)], ["nested_through", () => nestedThrough(0)], ["nested_closure", nestedClosure],
];
let sink = 0;
for (const [name, run] of forms) {
  let best = Infinity;
  for (let r = 0; r < 7; r++) {
    const t = performance.now();
    for (let k = 0; k < 300; k++) sink += run();
    best = Math.min(best, ((performance.now() - t) * 1e6) / (300 * N));
  }
  console.log(name, best.toFixed(3));
}
if (sink === -1 || early.length !== 3) console.log("unexpected", 0);
export {};
