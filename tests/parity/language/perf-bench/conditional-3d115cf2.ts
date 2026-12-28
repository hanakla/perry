// perry-test: run-timeout=100
const o = { b: 2 };
let sink = 0;
function literal(n: number): void { for (let i = 0; i < n; i++) { const c = i % 2 === 0; const r: any = { a: 1, ...(c && { b: 2 }) }; sink += r.a; } }
function outside(n: number): void { for (let i = 0; i < n; i++) { const c = i % 2 === 0; const r: any = { a: 1, ...(c && o) }; sink += r.a; } }
function always(n: number): void { for (let i = 0; i < n; i++) { const r: any = { a: 1, ...o }; sink += r.a; } }
const forms: [string, string, (n: number) => void][] = [
  ["literal", "{a: 1, ...(c && {b: 2})}", literal],
  ["outside", "{a: 1, ...(c && o)}", outside],
  ["always", "{a: 1, ...o}", always],
];
for (const [, name, f] of forms) {
  f(200000);
  let best = 1e9; const end = performance.now() + 700;
  while (performance.now() < end) { const t = performance.now(); f(20000); best = Math.min(best, (performance.now() - t) * 1e6 / 20000); }
  console.log(name.padEnd(34) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
