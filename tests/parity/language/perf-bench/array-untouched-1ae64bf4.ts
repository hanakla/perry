// perry-test: run-timeout=100
// ns for a call that no table row answers, in a program that never reads Array.prototype.
const N = 400000;
const pick = (x: any): any => x;
function array_foreach_this_0(): any { const m = pick([]), f = () => 1, o = {}; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f, o); } return t; }
let best = Infinity, sink: any = 0;
for (let r = 0; r < 7; r++) {
  const t = performance.now();
  sink = array_foreach_this_0();
  best = Math.min(best, (performance.now() - t) * 1e6 / N);
}
console.log("array_foreach_this_0", best.toFixed(2));
if (sink === "x") console.log("sink", 0);
