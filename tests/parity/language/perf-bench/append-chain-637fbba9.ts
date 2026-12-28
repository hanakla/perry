// perry-test: run-timeout=100
// `s = s + "[" + value + "]"` in a loop, restarted before the string is long.
const N = 2000; let sink = 0;
const names: string[] = [], nums: number[] = [], mixed: any[] = [], flags: any[] = [], objects: any[] = [];
class Id { n: number; constructor(n: number) { this.n = n; } toString() { return "#" + this.n; } }
for (let i = 0; i < N; i++) { names.push("name" + i); nums.push(i); mixed.push(i % 2 ? i : "m" + i); flags.push(i % 3 === 0); objects.push(new Id(i)); }
const cases: [string, () => number][] = [
  ["append [ + i + ]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "[" + i + "]"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["append [ + number[i] + ]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "[" + nums[i] + "]"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["append [ + string[i] + ]", () => { let s = ""; for (let i = 0; i < N; i++) s = s + "[" + names[i] + "]"; return s.length; }],
  ["append [ + any[i] + ]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "[" + mixed[i] + "]"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["append [ + boolean[i] + ]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "[" + flags[i] + "]"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["append [ + object[i] + ]", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + "[" + objects[i] + "]"; if (i % 20 === 19) { t += s.length; s = ""; } } return t; }],
  ["append string[i] + comma", () => { let s = ""; for (let i = 0; i < N; i++) s = s + names[i] + ","; return s.length; }],
  ["append two literals", () => { let s = ""; for (let i = 0; i < N; i++) s = s + "ab" + "cd"; return s.length; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(32) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
