// perry-test: run-timeout=100
// ns for one m.forEach(k) on an empty Map that returns at checkpoint k of the call path; "whole" is the real call.
const N = 400000;
const m = new Map();
const f: any = () => 1;
function run(c: any): void { const e = new Map(); for (let i = 0; i < N; i++) e.forEach(c); }
const marks: [string, any][] = [];
for (let k = 1; k <= 19; k++) marks.push(["cp" + String(k).padStart(2, "0"), k]);
marks.push(["whole", f]);
const best: Record<string, number> = {};
for (let r = 0; r < 9; r++) for (const [name, c] of marks) {
  const t = performance.now();
  try { run(c); } catch { continue; }
  const d = (performance.now() - t) * 1e6 / N;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) if (best[name] > 1) console.log(name, best[name].toFixed(2));
if (m.size > 0) console.log("sink");
