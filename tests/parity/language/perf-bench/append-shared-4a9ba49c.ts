// perry-test: run-timeout=100
// `s = s + a + b` where a closure or the module holds `s`, or a call evaluates the second operand.
const N = 2000; let sink = 0;
const names: string[] = [], nums: number[] = [], flags: any[] = [];
for (let i = 0; i < N; i++) { names.push("name" + i); nums.push(i); flags.push(i % 3 === 0); }
let held = "";
const id = (v: any): any => v;
const cases: [string, () => number][] = [
  ["module s, strings", () => { let t = 0; for (let i = 0; i < N; i++) { held = held + names[i] + names[N - 1 - i]; if (i % 20 === 19) { t += held.length; held = ""; } } return t; }],
  ["module s, numbers", () => { let t = 0; for (let i = 0; i < N; i++) { held = held + nums[i] + nums[N - 1 - i]; if (i % 20 === 19) { t += held.length; held = ""; } } return t; }],
  ["captured s, strings", () => { let s = "", t = 0; const clear = () => { t += s.length; s = ""; }; for (let i = 0; i < N; i++) { s = s + names[i] + names[N - 1 - i]; if (i % 20 === 19) clear(); } return t; }],
  ["captured s, booleans", () => { let s = "", t = 0; const clear = () => { t += s.length; s = ""; }; for (let i = 0; i < N; i++) { s = s + flags[i] + flags[N - 1 - i]; if (i % 20 === 19) clear(); } return t; }],
  ["a call behind a string", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + names[i] + id(names[N - 1 - i]); if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["four strings", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + names[i] + names[N - 1 - i] + names[i] + names[N - 1 - i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 20; r++) sink += f();
  let b = 1e9; const end = performance.now() + 250;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 3; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 3 * 1e6 / N); }
  console.log(name.padEnd(36) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
