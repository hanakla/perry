// perry-test: run-timeout=100
// The same operands in a chain of two and of three.
const N = 2000; let sink = 0;
const text = (n: number, i: number): string => { let s = String(100000 + i); while (s.length < n) s += "k"; return s; };
const big: number[] = [], fl: number[] = [], s6: string[] = [], s30: string[] = [], s300: string[] = [];
for (let i = 0; i < N; i++) { big.push(1000000 + i * 37); fl.push(i + 0.37); s6.push(text(6, i)); s30.push(text(30, i)); s300.push(text(300, i)); }
const cases: [string, () => number][] = [
  ["0 loop | read s6[i].length", () => { let t = 0; for (let i = 0; i < N; i++) t += s6[i].length; return t; }],
  ["0 loop | read big[i]", () => { let t = 0; for (let i = 0; i < N; i++) t += big[i]; return t; }],
  ["three operands | i 4 digits", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${i}b`.length; return t; }],
  ["three operands | 7 digits", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${big[i]}b`.length; return t; }],
  ["three operands | fraction", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${fl[i]}b`.length; return t; }],
  ["three operands | string 6", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${s6[i]}b`.length; return t; }],
  ["three operands | string 30", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${s30[i]}b`.length; return t; }],
  ["three operands | string 300", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${s300[i]}b`.length; return t; }],
  ["two operands | a + i 4 digits", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a" + i).length; return t; }],
  ["two operands | i 4 digits + px", () => { let t = 0; for (let i = 0; i < N; i++) t += (i + "px").length; return t; }],
  ["two operands | a + 7 digits", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a" + big[i]).length; return t; }],
  ["two operands | 7 digits + px", () => { let t = 0; for (let i = 0; i < N; i++) t += (big[i] + "px").length; return t; }],
  ["two operands | a + string 6", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a" + s6[i]).length; return t; }],
  ["two operands | string 6 + px", () => { let t = 0; for (let i = 0; i < N; i++) t += (s6[i] + "px").length; return t; }],
  ["two operands | a + string 30", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a" + s30[i]).length; return t; }],
  ["two operands | string 30 + px", () => { let t = 0; for (let i = 0; i < N; i++) t += (s30[i] + "px").length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(40) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
