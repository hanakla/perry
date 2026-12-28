// perry-test: run-timeout=100
// Time of `"x" + n` and `n + "x"` with n declared a number, by what n holds.
const N = 2000; let sink = 0;
const flags: any[] = [true, false, true, false], none: any[] = [undefined, null, undefined, null], bigs: any[] = [12n, 34n, 56n, 78n], shorts: any[] = ["a", "b", "c", "d"], longs: any[] = ["a string on the heap", "another string on the heap", "one more on the heap", "the last on the heap"];
const objs: any[] = [1, 2, 3, 4].map((v) => ({ valueOf: () => v, toString: () => String(v) })), arrs: any[] = [[1], [2], [3], [4]];
const prefixes = ["a prefix on the heap", "another prefix on the heap", "short", "ab"].map((x) => x + String(sink || ""));
const joined = (s: string, n: number): string => { const text = String(s); return text + n; };
const joinedLeft = (n: number, s: string): string => { const text = String(s); return n + text; };
const cases: [string, () => number][] = [
  ["variable + value | number, small", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], i & 7).length; return t; }],
  ["value + variable | number, small", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft(i & 7, prefixes[i & 3]).length; return t; }],
  ["variable + value | number, 4 digits", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], 1000 + (i & 1023)).length; return t; }],
  ["value + variable | number, 4 digits", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft(1000 + (i & 1023), prefixes[i & 3]).length; return t; }],
  ["variable + value | number, fraction", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], (i & 1023) + 0.5).length; return t; }],
  ["value + variable | number, fraction", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft((i & 1023) + 0.5, prefixes[i & 3]).length; return t; }],
  ["variable + value | boolean", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], flags[i & 3]).length; return t; }],
  ["value + variable | boolean", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft(flags[i & 3], prefixes[i & 3]).length; return t; }],
  ["variable + value | undefined and null", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], none[i & 3]).length; return t; }],
  ["value + variable | undefined and null", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft(none[i & 3], prefixes[i & 3]).length; return t; }],
  ["variable + value | bigint", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], bigs[i & 3]).length; return t; }],
  ["value + variable | bigint", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft(bigs[i & 3], prefixes[i & 3]).length; return t; }],
  ["variable + value | short string", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], shorts[i & 3]).length; return t; }],
  ["value + variable | short string", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft(shorts[i & 3], prefixes[i & 3]).length; return t; }],
  ["variable + value | heap string", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], longs[i & 3]).length; return t; }],
  ["value + variable | heap string", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft(longs[i & 3], prefixes[i & 3]).length; return t; }],
  ["variable + value | object", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], objs[i & 3]).length; return t; }],
  ["value + variable | object", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft(objs[i & 3], prefixes[i & 3]).length; return t; }],
  ["variable + value | array", () => { let t = 0; for (let i = 0; i < N; i++) t += joined(prefixes[i & 3], arrs[i & 3]).length; return t; }],
  ["value + variable | array", () => { let t = 0; for (let i = 0; i < N; i++) t += joinedLeft(arrs[i & 3], prefixes[i & 3]).length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(40) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
