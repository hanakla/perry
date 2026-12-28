// perry-test: run-timeout=100
// `String(n)` of a parameter that is only declared `number`.
const N = 2000; let sink = 0;
const small: number[] = [], large: number[] = [], mixed: (number | string)[] = [];
for (let i = 0; i < N; i++) { small.push(i); large.push(1000000 + i * 37); mixed.push(i % 2 ? i : String(i)); }
const three = (n: number): string => "a" + String(n) + "b";
const four = (n: number, s: string): string => "a" + String(n) + s + "b";
const two = (n: number): string => "a" + String(n);
const cases: [string, () => number][] = [
  ["param a + String(n)", () => { let t = 0; for (let i = 0; i < N; i++) t += two(small[i]).length; return t; }],
  ["param a + String(n) + b", () => { let t = 0; for (let i = 0; i < N; i++) t += three(small[i]).length; return t; }],
  ["param a + String(n) + s + b", () => { let t = 0; for (let i = 0; i < N; i++) t += four(small[i], "xy").length; return t; }],
  ["param a + String(7 digits) + b", () => { let t = 0; for (let i = 0; i < N; i++) t += three(large[i]).length; return t; }],
  ["param a + String(7 digits) + s + b", () => { let t = 0; for (let i = 0; i < N; i++) t += four(large[i], "xy").length; return t; }],
];
sink += three(mixed[1] as number).length + four(mixed[0] as number, "z").length + two(mixed[0] as number).length;
for (const [name, f] of cases) {
  for (let r = 0; r < 200; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(38) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
