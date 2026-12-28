// perry-test: run-timeout=100
// Time of `"x" + n` and `n + "x"` with n declared a number, by what n holds.
const N = 2000; let sink = 0;
const flags: any[] = [true, false, true, false], none: any[] = [undefined, null, undefined, null], bigs: any[] = [12n, 34n, 56n, 78n], shorts: any[] = ["a", "b", "c", "d"], longs: any[] = ["a string on the heap", "another string on the heap", "one more on the heap", "the last on the heap"];
const objs: any[] = [1, 2, 3, 4].map((v) => ({ valueOf: () => v, toString: () => String(v) })), arrs: any[] = [[1], [2], [3], [4]];
const right = (n: number): string => "x" + n; const left = (n: number): string => n + " px";
const cases: [string, () => number][] = [
  ["right | number, small", () => { let t = 0; for (let i = 0; i < N; i++) t += right(i & 7).length; return t; }],
  ["left | number, small", () => { let t = 0; for (let i = 0; i < N; i++) t += left(i & 7).length; return t; }],
  ["right | number, 4 digits", () => { let t = 0; for (let i = 0; i < N; i++) t += right(1000 + (i & 1023)).length; return t; }],
  ["left | number, 4 digits", () => { let t = 0; for (let i = 0; i < N; i++) t += left(1000 + (i & 1023)).length; return t; }],
  ["right | boolean", () => { let t = 0; for (let i = 0; i < N; i++) t += right(flags[i & 3]).length; return t; }],
  ["left | boolean", () => { let t = 0; for (let i = 0; i < N; i++) t += left(flags[i & 3]).length; return t; }],
  ["right | undefined", () => { let t = 0; for (let i = 0; i < N; i++) t += right(none[i & 3]).length; return t; }],
  ["left | undefined", () => { let t = 0; for (let i = 0; i < N; i++) t += left(none[i & 3]).length; return t; }],
  ["right | bigint", () => { let t = 0; for (let i = 0; i < N; i++) t += right(bigs[i & 3]).length; return t; }],
  ["left | bigint", () => { let t = 0; for (let i = 0; i < N; i++) t += left(bigs[i & 3]).length; return t; }],
  ["right | short string", () => { let t = 0; for (let i = 0; i < N; i++) t += right(shorts[i & 3]).length; return t; }],
  ["left | short string", () => { let t = 0; for (let i = 0; i < N; i++) t += left(shorts[i & 3]).length; return t; }],
  ["right | heap string", () => { let t = 0; for (let i = 0; i < N; i++) t += right(longs[i & 3]).length; return t; }],
  ["left | heap string", () => { let t = 0; for (let i = 0; i < N; i++) t += left(longs[i & 3]).length; return t; }],
  ["right | object", () => { let t = 0; for (let i = 0; i < N; i++) t += right(objs[i & 3]).length; return t; }],
  ["left | object", () => { let t = 0; for (let i = 0; i < N; i++) t += left(objs[i & 3]).length; return t; }],
  ["right | array", () => { let t = 0; for (let i = 0; i < N; i++) t += right(arrs[i & 3]).length; return t; }],
  ["left | array", () => { let t = 0; for (let i = 0; i < N; i++) t += left(arrs[i & 3]).length; return t; }],
  ["String.prototype.concat | number", () => { let t = 0; const m: any = "x"; for (let i = 0; i < N; i++) t += m.concat(i & 1023).length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(40) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
