// perry-test: run-timeout=100
// ns for a round. Each form enters a changed place of the compiler with constants that no code can read early.
type Item = { x: number };
function add(p: number, q: number): number { return p + q; }
function twice(x: number): number { return x * 2; }
const N = 4096;
const a = new Float64Array(N), b = new Float64Array(N);
for (let i = 0; i < N; i++) a[i] = i & 7;
const items: Item[] = Array.from({ length: 256 }, () => ({ x: 0 }));
const o: any = { size: 0 };
const pair: any = [1, 2];
const small = Array.from({ length: 256 }, (_, i) => (i * 7919) % 256);

// No switch, and no constant that something reads early.
function loop(): number { let s = 0; for (let i = 0; i < N; i++) s += a[i]; return s; }
function loopNested(): number { const WIDTH = 64; let s = 0; for (let i = 0; i < 64; i++) { for (let j = 0; j < WIDTH; j++) { s += a[i * 64 + j]; } } return s; }
function loopCallee(): number { const f = twice; for (let i = 0; i < N; i++) { b[i] = f(a[i]); } return b[9]; }
function loopStart(): number { const START = 8; let s = 0; for (let i = START; i < N; i++) s += a[i]; return s; }
function loopDown(): number { let s = 0; for (let i = N - 1; i >= 0; i--) s += a[i]; return s; }
function loopAssign(): number { let s = 0; let i: number; for (i = 0; i < 4096; i++) s += a[i]; return s + i; }
function loopAssignStore(): number { let i: number; for (i = 0; i < 4096; i++) b[i] = a[i] * 2; return b[9] + i; }
function loopObjects(): number { const ROUNDS = 16; for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < 256; i++) { const t = items[i]; t.x = r + i; } return items[9].x; }
function keyStore(): number { const KEY = "size"; for (let i = 0; i < N; i++) o[KEY] = i; return o.size; }
function keyAdd(): number { const KEY = "size"; o.size = 0; for (let i = 0; i < N; i++) o[KEY] += i; return o.size; }
function element(): number { const SIZES = [3, 5, 7]; let s = 0; for (let i = 0; i < N; i++) s += a[i] * SIZES[1]; return s; }
function call(): number { const f = add; let s = 0; for (let i = 0; i < N; i++) s = f(s, a[i]); return s; }
function callSpread(): number { const f: any = add; let s = 0; for (let i = 0; i < N; i++) s += f(...pair); return s; }
function sortByCallee(): number { const f = twice; let s = 0; for (let k = 0; k < 16; k++) { const c = small.slice(); c.sort((x, y) => f(x) - f(y)); s += c[3]; } return s; }
function options(): number { const INIT = { accept: "text/plain" }; let s = 0; for (let i = 0; i < 64; i++) s += new Headers(INIT).get("accept")!.length; return s; }
// A let that a closure reads: its writes carry a check.
function letHeld(): number { const read = () => held; let held = 0; for (let i = 0; i < N; i++) held = i; return read(); }

// A switch without a constant, and one whose constants only the code after them reads.
function switchBare(): number { let s = 0; for (let i = 0; i < N; i++) { switch (i & 3) { case 0: s += 1; break; case 1: s += 2; break; case 2: s += 3; break; default: s += 4; } } return s; }
function switchConst(): number { let s = 0; for (let i = 0; i < N; i++) { switch (i & 3) { case 0: { const p = i + 1; s += p; break; } case 1: const q = i + 2; s += q; break; default: s += 4; } } return s; }
function switchKnown(op: number): number { switch (op) { case 0: const KEY = "size"; const f = add; const WIDTH = 64; let s = 0; for (let i = 0; i < 64; i++) { for (let j = 0; j < WIDTH; j++) { s = f(s, a[i * 64 + j]); o[KEY] = s; } } return s; default: return 0; } }

const forms: [string, () => number][] = [
  ["loop", loop], ["loop_nested", loopNested], ["loop_callee", loopCallee], ["loop_start", loopStart], ["loop_down", loopDown], ["loop_assign", loopAssign], ["loop_assign_store", loopAssignStore], ["loop_objects", loopObjects],
  ["key_store", keyStore], ["key_add", keyAdd], ["element", element], ["call", call], ["call_spread", callSpread], ["sort_by_callee", sortByCallee], ["options", options], ["let_held", letHeld],
  ["switch_bare", switchBare], ["switch_const", switchConst], ["switch_known", () => switchKnown(0)],
];
let sink = 0;
for (const [name, run] of forms) {
  let best = Infinity;
  const rounds = name === "options" ? 64 : N;
  for (let r = 0; r < 7; r++) {
    const t = performance.now();
    for (let k = 0; k < 100; k++) sink += run();
    best = Math.min(best, ((performance.now() - t) * 1e6) / (100 * rounds));
  }
  console.log(name, best.toFixed(3));
}
if (sink === -1) console.log("sink", 0);
export {};
