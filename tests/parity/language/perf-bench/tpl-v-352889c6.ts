// perry-test: run-timeout=100
const N = 2000;
let sink = 0;
const nums: number[] = []; const fl: number[] = []; const names: string[] = []; const keyed: string[] = [];
const map = new Map<string, number>(); const big: number[] = [];
for (let i = 0; i < N; i++) { nums.push(i); fl.push(i + 0.5); names.push("n" + (i % 50)); map.set(`a${i}b`, i); keyed.push(`a${i}b`); big.push(1000000 + i * 7919); }
const cases: [string, () => number][] = [
  ["tpl a${i}b .length", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${i}b`.length; return t; }],
  ["plus 'a'+i+'b' .length", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a" + i + "b").length; return t; }],
  ["tpl ${i} .length", () => { let t = 0; for (let i = 0; i < N; i++) t += `${i}`.length; return t; }],
  ["tpl a${i} .length", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${i}`.length; return t; }],
  ["tpl ${i}b .length", () => { let t = 0; for (let i = 0; i < N; i++) t += `${i}b`.length; return t; }],
  ["tpl ${i},${j}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${i},${i + 1}`.length; return t; }],
  ["tpl item-${i}-end-of-key", () => { let t = 0; for (let i = 0; i < N; i++) t += `item-${i}-end-of-key`.length; return t; }],
  ["tpl big number", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${big[i]}b`.length; return t; }],
  ["tpl fraction", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${fl[i]}b`.length; return t; }],
  ["tpl ${name}:${i}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${names[i]}:${i}`.length; return t; }],
  ["map.get(tpl)", () => { let t = 0; for (let i = 0; i < N; i++) t += map.get(`a${i}b`)!; return t; }],
  ["tpl === stored", () => { let t = 0; for (let i = 0; i < N; i++) if (`a${i}b` === keyed[i]) t++; return t; }],
  ["push + join", () => { const a: string[] = []; for (let i = 0; i < N; i++) a.push(`a${i}b`); return a.join(",").length; }],
  ["push only", () => { const a: string[] = []; for (let i = 0; i < N; i++) a.push(`a${i}b`); return a.length; }],
  ["charCodeAt", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${i}b`.charCodeAt(1); return t; }],
  ["new Set(tpl)", () => { const s = new Set<string>(); for (let i = 0; i < N; i++) s.add(`${i},${i + 1}`); return s.size; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 200; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(28) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
