// perry-test: run-timeout=100
// ns for a read of a constant array. "case" is an array of a switch, whose read can throw.
const N = 20_000_000;
function inFunction(): number { const SIZES = [10, 20, 30]; let t = 0; for (let i = 0; i < N; i++) t += SIZES[0] + SIZES[1] * i; return t; }
const TABLE = [10, 20, 30];
function inModule(): number { let t = 0; for (let i = 0; i < N; i++) t += TABLE[0] + TABLE[1] * i; return t; }
function inClosure(): number { const SIZES = [10, 20, 30]; const at = (i: number): number => SIZES[0] + SIZES[1] * i; let t = 0; for (let i = 0; i < N; i++) t += at(i); return t; }
function inCase(op: number): number {
  let t = 0;
  switch (op) {
    case 0: const SIZES = [10, 20, 30];
    case 1: for (let i = 0; i < N; i++) t += SIZES[0] + SIZES[1] * i;
  }
  return t;
}
const forms: [string, () => number][] = [["function", inFunction], ["module", inModule], ["closure", inClosure], ["case", () => inCase(0)]];
let sink = 0;
for (const [name, run] of forms) {
  let best = Infinity;
  for (let r = 0; r < 5; r++) {
    const t = performance.now();
    sink += run();
    best = Math.min(best, ((performance.now() - t) * 1e6) / N);
  }
  console.log(name, best.toFixed(3));
}
if (sink === -1) console.log("sink", 0);
export {};
