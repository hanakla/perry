// perry-test: run-timeout=100
// The appends of append-forms.ts, where the finished string is read once: `charCodeAt` needs its text.
const N = 2000; let sink = 0;
const names: string[] = [], nums: number[] = [], mixed: any[] = [], flags: any[] = [];
for (let i = 0; i < N; i++) { names.push("name" + i); nums.push(i); mixed.push(i % 2 ? i : "m" + i); flags.push(i % 3 === 0); }
const used = (s: string): number => s.charCodeAt(s.length >> 1);
const cases: [string, () => number][] = [
  ["20 appends: string", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + names[i] + names[N - 1 - i]; if (i % 20 === 19) { t += used(s); s = ""; } } return t; }],
  ["20 appends: number", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + nums[i] + nums[N - 1 - i]; if (i % 20 === 19) { t += used(s); s = ""; } } return t; }],
  ["20 appends: boolean", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + flags[i] + flags[N - 1 - i]; if (i % 20 === 19) { t += used(s); s = ""; } } return t; }],
  ["20 appends: any", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + mixed[i] + mixed[N - 1 - i]; if (i % 20 === 19) { t += used(s); s = ""; } } return t; }],
  ["20 appends: any and a comma", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s = s + mixed[i] + ","; if (i % 20 === 19) { t += used(s); s = ""; } } return t; }],
  ["20 appends: += string", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s += names[i]; if (i % 20 === 19) { t += used(s); s = ""; } } return t; }],
  ["20 appends: += number", () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s += nums[i]; if (i % 20 === 19) { t += used(s); s = ""; } } return t; }],
  ["2000 appends: string", () => { let s = ""; for (let i = 0; i < N; i++) s = s + names[i] + names[N - 1 - i]; return used(s); }],
  ["2000 appends: number", () => { let s = ""; for (let i = 0; i < N; i++) s = s + nums[i] + nums[N - 1 - i]; return used(s); }],
  ["2000 appends: boolean", () => { let s = ""; for (let i = 0; i < N; i++) s = s + flags[i] + flags[N - 1 - i]; return used(s); }],
  ["2000 appends: any and a comma", () => { let s = ""; for (let i = 0; i < N; i++) s = s + mixed[i] + ","; return used(s); }],
  ["2000 appends: += string", () => { let s = ""; for (let i = 0; i < N; i++) s += names[i]; return used(s); }],
  ["2000 appends: += number", () => { let s = ""; for (let i = 0; i < N; i++) s += nums[i]; return used(s); }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 20; r++) sink += f();
  let b = 1e9; const end = performance.now() + 250;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 3; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 3 * 1e6 / N); }
  console.log(name.padEnd(36) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
