// perry-test: run-timeout=100
// `${s}:${n}` with a short string and a parameter that is declared `number` and holds a fraction.
const N = 2000; let sink = 0;
const names = Array.from({ length: N }, (_, i) => "k" + (i % 50)), fractions = Array.from({ length: N }, (_, i) => i * 1.37 + 0.5);
const key = (s: string, n: number): string => `${s}:${n}`;
const call = (s: string, n: number): string => s + ":" + String(n);
const cases: [string, () => number][] = [
  ["template s:n, fraction", () => { let t = 0; for (let i = 0; i < N; i++) t += key(names[i], fractions[i]).length; return t; }],
  ["s + : + String(n), fraction", () => { let t = 0; for (let i = 0; i < N; i++) t += call(names[i], fractions[i]).length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 200; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(38) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
