// perry-test: run-timeout=100
// `s = s + "[" + value + "]"` and `s += value`: a string that stays short (120 characters at
// most), one that grows for 2000 appends, and a function that appends three times.
const N = 2000; let sink = 0;
const names: string[] = [], nums: number[] = [], mixed: any[] = [];
for (let i = 0; i < N; i++) { names.push("name" + i); nums.push(i); mixed.push(i % 2 ? i : "m" + i); }
const three = (a: any, count: number): string => { let s = "<"; for (let k = 0; k < count; k++) s = s + "," + a; return s; };
const cases: [string, () => number][] = [
  ["short [ + i + ]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "[" + i + "]"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["short [ + number[i] + ]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "[" + nums[i] + "]"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["short [ + string[i] + ]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "[" + names[i] + "]"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["short [ + any[i] + ]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "[" + mixed[i] + "]"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["short two literals", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "ab" + "cd"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["short += string[i]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s += names[i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["short += i", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s += i; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["short += literal", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s += "x"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["long [ + i + ]", () => { let s = ""; for (let i = 0; i < N; i++) { s = s + "[" + i + "]"; } return s.length; }],
  ["long [ + number[i] + ]", () => { let s = ""; for (let i = 0; i < N; i++) { s = s + "[" + nums[i] + "]"; } return s.length; }],
  ["long [ + string[i] + ]", () => { let s = ""; for (let i = 0; i < N; i++) { s = s + "[" + names[i] + "]"; } return s.length; }],
  ["long [ + any[i] + ]", () => { let s = ""; for (let i = 0; i < N; i++) { s = s + "[" + mixed[i] + "]"; } return s.length; }],
  ["long two literals", () => { let s = ""; for (let i = 0; i < N; i++) { s = s + "ab" + "cd"; } return s.length; }],
  ["long += string[i]", () => { let s = ""; for (let i = 0; i < N; i++) { s += names[i]; } return s.length; }],
  ["long += i", () => { let s = ""; for (let i = 0; i < N; i++) { s += i; } return s.length; }],
  ["long += literal", () => { let s = ""; for (let i = 0; i < N; i++) { s += "x"; } return s.length; }],
  ["three appends of a string", () => { let t = 0; for (let i = 0; i < N; i++) t += three(names[i], 3).length; return t; }],
  ["three appends of a number", () => { let t = 0; for (let i = 0; i < N; i++) t += three(i, 3).length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 20; r++) sink += f();
  let b = 1e9; const end = performance.now() + 250;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 3; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 3 * 1e6 / N); }
  console.log(name.padEnd(32) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
