// perry-test: run-timeout=100
// `s = s + a + b` in a loop with two values, restarted before the string is long.
const N = 2000; let sink = 0;
const names: string[] = [], nums: number[] = [], mixed: any[] = [], flags: any[] = [];
for (let i = 0; i < N; i++) { names.push("name" + i); nums.push(i); mixed.push(i % 2 ? i : "m" + i); flags.push(i % 3 === 0); }
const cases: [string, () => number][] = [
  ['s + a + b, string', () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + names[i] + names[N - 1 - i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ['s + "," + a + b, string', () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "," + names[i] + names[N - 1 - i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ['s + a + b, number', () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + nums[i] + nums[N - 1 - i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ['s + "," + a + b, number', () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "," + nums[i] + nums[N - 1 - i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ['s + a + b, any', () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + mixed[i] + mixed[N - 1 - i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ['s + "," + a + b, any', () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "," + mixed[i] + mixed[N - 1 - i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ['s + a + b, boolean', () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + flags[i] + flags[N - 1 - i]; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ['s + a + b, string locals', () => { let s = "", t = 0; for (let i = 0; i < N; i++) { const a = names[i], b = names[N - 1 - i]; s = s + a + b; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(32) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
