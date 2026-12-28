// perry-test: run-timeout=100
// where the time of `list.push(...a)` goes: the loop, the list's growth and the append
const N = 2000; let sink = 0;
const nums: number[][] = [], objs: any[][] = []; const o = { v: 1 };
for (let i = 0; i < N; i++) { nums.push([i, i + 1, i + 2]); objs.push([{ i }, { i }, o]); }
const kept: number[] = []; const keptObjs: any[] = [];
const cases: [string, () => number][] = [
  ["loop only", () => { let t = 0; for (let i = 0; i < N; i++) t += nums[i].length; return t; }],
  ["three reads", () => { let t = 0; for (let i = 0; i < N; i++) { const a = nums[i]; t += a[0] + a[1] + a[2]; } return t; }],
  ["push(a, b, c) grown", () => { const l: number[] = []; for (let i = 0; i < N; i++) { const a = nums[i]; l.push(a[0], a[1], a[2]); } return l.length; }],
  ["3 pushes grown", () => { const l: number[] = []; for (let i = 0; i < N; i++) { const a = nums[i]; l.push(a[0]); l.push(a[1]); l.push(a[2]); } return l.length; }],
  ["3 pushes reused", () => { kept.length = 0; for (let i = 0; i < N; i++) { const a = nums[i]; kept.push(a[0]); kept.push(a[1]); kept.push(a[2]); } return kept.length; }],
  ["push(...a) grown", () => { const l: number[] = []; for (let i = 0; i < N; i++) l.push(...nums[i]); return l.length; }],
  ["push(...a) reused", () => { kept.length = 0; for (let i = 0; i < N; i++) kept.push(...nums[i]); return kept.length; }],
  ["push(...a) objects grown", () => { const l: any[] = []; for (let i = 0; i < N; i++) l.push(...objs[i]); return l.length; }],
  ["push(...a) objects reused", () => { keptObjs.length = 0; for (let i = 0; i < N; i++) keptObjs.push(...objs[i]); return keptObjs.length; }],
  ["push(...a) onto 20 lists of 300", () => { let t = 0; for (let k = 0; k < 20; k++) { const l: number[] = []; for (let i = 0; i < 100; i++) l.push(...nums[k * 100 + i]); t += l.length; } return t; }],
  ["push(...a) onto [], one each", () => { let t = 0; for (let i = 0; i < N; i++) { const l: number[] = []; l.push(...nums[i]); t += l.length; } return t; }],
];
for (const [name, f] of cases) { for (let i = 0; i < 60; i++) sink += f(); let b = 1e9; for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 20; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); } console.log(name + "\t" + b.toFixed(1)); }
if (sink === 0.5) console.log(sink);
