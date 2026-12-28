// perry-test: run-timeout=100
// us of the single calls of one method in a fresh process: the longest one, which one it was, and all of them together.
const pick = (x: any): any => x;
const m = pick([]), f = () => 1, o = {};
const N = 6000;
const at = new Float64Array(N + 1);
let sink: any;
at[0] = performance.now();
for (let i = 0; i < N; i++) { sink = m.forEach(f, o); at[i + 1] = performance.now(); }
let longest = 0, which = 0;
for (let i = 1; i < N; i++) { const d = at[i + 1] - at[i]; if (d > longest) { longest = d; which = i; } }
console.log("first call", ((at[1] - at[0]) * 1000).toFixed(2));
console.log("longest later call", (longest * 1000).toFixed(2));
console.log("all calls", ((at[N] - at[0]) * 1000).toFixed(2));
console.log("number of the longest call is", which);
if (sink === "x") console.log("sink", 0);
