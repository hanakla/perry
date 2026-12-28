// perry-test: run-timeout=100
// ns for a round of a loop that uses a constant. "case" is a constant of a switch, whose read can throw.
function twice(x: number): number { return x * 2; }
type Item = { x: number };
const a = new Float64Array(4096), b = new Float64Array(4096);
for (let i = 0; i < 4096; i++) a[i] = i;
const items: Item[] = Array.from({ length: 256 }, () => ({ x: 0 }));
function nested(): number { const WIDTH = 64; let sum = 0; for (let i = 0; i < 64; i++) { for (let j = 0; j < WIDTH; j++) { sum += a[i * 64 + j]; } } return sum; }
function nestedCase(op: number): number { let sum = 0; switch (op) { case 0: const WIDTH = 64; case 1: for (let i = 0; i < 64; i++) { for (let j = 0; j < WIDTH; j++) { sum += a[i * 64 + j]; } } } return sum; }
function callee(): number { const f = twice; for (let i = 0; i < 4096; i++) { b[i] = f(a[i]); } return b[9]; }
function calleeEarlyClosure(): number { const run = () => { for (let i = 0; i < 4096; i++) { b[i] = f(a[i]); } }; const f = twice; run(); return b[9]; }
function outer(): number { const ROUNDS = 16; for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < 256; i++) { const o = items[i]; o.x = r + i; } return items[9].x; }
function outerCase(op: number): number { switch (op) { case 0: const ROUNDS = 16; case 1: for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < 256; i++) { const o = items[i]; o.x = r + i; } } return items[9].x; }
const forms: [string, () => number][] = [["nested", nested], ["nested_case", () => nestedCase(0)], ["callee", callee], ["callee_early_closure", calleeEarlyClosure], ["outer", outer], ["outer_case", () => outerCase(0)]];
let sink = 0;
for (const [name, run] of forms) {
  let best = Infinity;
  for (let r = 0; r < 7; r++) {
    const t = performance.now();
    for (let k = 0; k < 2000; k++) sink += run();
    best = Math.min(best, ((performance.now() - t) * 1e6) / (2000 * 4096));
  }
  console.log(name, best.toFixed(3));
}
if (sink === -1) console.log("sink", 0);
export {};
