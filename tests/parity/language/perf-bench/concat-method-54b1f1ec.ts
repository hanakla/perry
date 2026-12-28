// perry-test: run-timeout=100
// Time of `String.prototype.concat` on a receiver of type any.
const N = 2000; let sink = 0;
const m: any[] = ["x", "a receiver on the heap"]; const texts: any[] = ["ab", "cd"], longs: any[] = ["a text on the heap", "another text on the heap"], flags: any[] = [true, undefined], objs: any[] = [{ toString: () => "a" }, { toString: () => "b" }];
const cases: [string, () => number][] = [
  ["concat | number", () => { let t = 0; for (let i = 0; i < N; i++) t += m[i & 1].concat(i & 1023).length; return t; }],
  ["concat | short string", () => { let t = 0; for (let i = 0; i < N; i++) t += m[i & 1].concat(texts[i & 1]).length; return t; }],
  ["concat | heap string", () => { let t = 0; for (let i = 0; i < N; i++) t += m[i & 1].concat(longs[i & 1]).length; return t; }],
  ["concat | boolean or undefined", () => { let t = 0; for (let i = 0; i < N; i++) t += m[i & 1].concat(flags[i & 1]).length; return t; }],
  ["concat | object", () => { let t = 0; for (let i = 0; i < N; i++) t += m[i & 1].concat(objs[i & 1]).length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(40) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
