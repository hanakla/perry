// perry-test: run-timeout=100
const N = 2000; let sink = 0;
const nums: number[][] = [], objs: any[][] = [], mixed: any[][] = [], big: number[][] = []; const o = { v: 1 };
for (let i = 0; i < N; i++) { nums.push([i, i + 1, i + 2]); objs.push([{ i }, { i }, o]); mixed.push([i, "s" + i, o]); }
for (let i = 0; i < 50; i++) big.push(Array.from({ length: 1000 }, (_, k) => k));
const cb = (list: any[], f: (...a: any[]) => number): number => f(...list);
const cases: [string, number, () => number][] = [
  ['[...nums]', N, () => { let t = 0; for (let i = 0; i < N; i++) t += [...nums[i]].length; return t; }],
  ['[...nums, 1]', N, () => { let t = 0; for (let i = 0; i < N; i++) t += [...nums[i], 1].length; return t; }],
  ['[1, ...nums]', N, () => { let t = 0; for (let i = 0; i < N; i++) t += [1, ...nums[i]].length; return t; }],
  ['[...objs, o]', N, () => { let t = 0; for (let i = 0; i < N; i++) t += [...objs[i], o].length; return t; }],
  ['[o, ...objs]', N, () => { let t = 0; for (let i = 0; i < N; i++) t += [o, ...objs[i]].length; return t; }],
  ['[...mixed, 1]', N, () => { let t = 0; for (let i = 0; i < N; i++) t += [...mixed[i], 1].length; return t; }],
  ['[...a, ...b]', N, () => { let t = 0; for (let i = 0; i < N; i++) t += [...nums[i], ...objs[i]].length; return t; }],
  ['[...1000, 1]', 50, () => { let t = 0; for (let i = 0; i < 50; i++) t += [...big[i], 1].length; return t; }],
  ['f(...nums) local', N, () => { let t = 0; const f = (a: number, b: number, c: number): number => a + b + c; for (let i = 0; i < N; i++) t += f(...(nums[i] as [number, number, number])); return t; }],
  ['f(0, ...nums)', N, () => { let t = 0; const f = (a: number, b: number, c: number): number => a + b + c; for (let i = 0; i < N; i++) t += f(0, ...(nums[i] as [number, number])); return t; }],
  ['cb(...list) param', N, () => { let t = 0; const f = (a: number, b: number, c: number): number => a + b + c; for (let i = 0; i < N; i++) t += cb(nums[i], f); return t; }],
  ['Math.max(...a)', N, () => { let t = 0; for (let i = 0; i < N; i++) t += Math.max(...nums[i]); return t; }],
  ['acc.push(...a)', N, () => { const a: number[] = []; for (let i = 0; i < N; i++) a.push(...nums[i]); return a.length; }],
];
for (const [name, n, f] of cases) { for (let i = 0; i < 100; i++) sink += f(); let b = 1e9; for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 25; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 25 * 1e6 / n); } console.log(name + '\t' + b.toFixed(1)); }
if (sink === 0.5) console.log(sink);
