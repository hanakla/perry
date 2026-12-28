// perry-test: run-timeout=100
// Time of `s = s + "x" + operand` up to a step of the append. The first literal selects the step.
const N = 2000; let sink = 0;
const text = (n: number, i: number): string => { let s = String(1000 + i); while (s.length < n) s += "k"; return s; };
const s8: string[] = [], s30: string[] = [], big: number[] = [], fl: number[] = [], flags: any[] = [], mixed: any[] = [];
for (let i = 0; i < N; i++) { s8.push(text(8, i)); s30.push(text(30, i)); big.push(1000000 + i * 37); fl.push(i + 0.37); flags.push(i % 3 === 0); mixed.push(i % 2 ? i : "m" + i); }
const start = "a start on the heap";
const cases: [string, () => number][] = [
  ["0 read | string 8", () => { let t = 0, v: any = 0; for (let i = 0; i < N; i++) { v = s8[i]; if (v === start) t++; } return t; }],
  ["1 call | string 8", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x01" + s8[i]; return s.length; }],
  ["2 +text | string 8", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x02" + s8[i]; return s.length; }],
  ["3 whole | string 8", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "x" + s8[i]; return s.length; }],
  ["4 whole, 20 appends | string 8", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "x" + s8[i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["0 read | string 30", () => { let t = 0, v: any = 0; for (let i = 0; i < N; i++) { v = s30[i]; if (v === start) t++; } return t; }],
  ["1 call | string 30", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x01" + s30[i]; return s.length; }],
  ["2 +text | string 30", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x02" + s30[i]; return s.length; }],
  ["3 whole | string 30", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "x" + s30[i]; return s.length; }],
  ["4 whole, 20 appends | string 30", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "x" + s30[i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["0 read | number 4 digits", () => { let t = 0, v: any = 0; for (let i = 0; i < N; i++) { v = i; if (v === start) t++; } return t; }],
  ["1 call | number 4 digits", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x01" + i; return s.length; }],
  ["2 +text | number 4 digits", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x02" + i; return s.length; }],
  ["3 whole | number 4 digits", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "x" + i; return s.length; }],
  ["4 whole, 20 appends | number 4 digits", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "x" + i; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["0 read | number 7 digits", () => { let t = 0, v: any = 0; for (let i = 0; i < N; i++) { v = big[i]; if (v === start) t++; } return t; }],
  ["1 call | number 7 digits", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x01" + big[i]; return s.length; }],
  ["2 +text | number 7 digits", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x02" + big[i]; return s.length; }],
  ["3 whole | number 7 digits", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "x" + big[i]; return s.length; }],
  ["4 whole, 20 appends | number 7 digits", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "x" + big[i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["0 read | fraction", () => { let t = 0, v: any = 0; for (let i = 0; i < N; i++) { v = fl[i]; if (v === start) t++; } return t; }],
  ["1 call | fraction", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x01" + fl[i]; return s.length; }],
  ["2 +text | fraction", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x02" + fl[i]; return s.length; }],
  ["3 whole | fraction", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "x" + fl[i]; return s.length; }],
  ["4 whole, 20 appends | fraction", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "x" + fl[i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["0 read | boolean", () => { let t = 0, v: any = 0; for (let i = 0; i < N; i++) { v = flags[i]; if (v === start) t++; } return t; }],
  ["1 call | boolean", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x01" + flags[i]; return s.length; }],
  ["2 +text | boolean", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x02" + flags[i]; return s.length; }],
  ["3 whole | boolean", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "x" + flags[i]; return s.length; }],
  ["4 whole, 20 appends | boolean", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "x" + flags[i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["0 read | any", () => { let t = 0, v: any = 0; for (let i = 0; i < N; i++) { v = mixed[i]; if (v === start) t++; } return t; }],
  ["1 call | any", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x01" + mixed[i]; return s.length; }],
  ["2 +text | any", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "\x02" + mixed[i]; return s.length; }],
  ["3 whole | any", () => { let s = start + sink % 1; for (let i = 0; i < N; i++) s = s + "x" + mixed[i]; return s.length; }],
  ["4 whole, 20 appends | any", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "x" + mixed[i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(40) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
