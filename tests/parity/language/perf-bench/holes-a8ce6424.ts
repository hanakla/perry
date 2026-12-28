// perry-test: run-timeout=100
let sink = 0; const o: any = {}; for (let i = 0; i < 1000; i++) o['k' + i] = i;
const small: any = { a: 1, b: 2, c: 3 };
const cases: [string, number, () => number][] = [
  ['Object.keys 1000', 1, () => Object.keys(o).length],
  ['Object.entries 1000', 1, () => Object.entries(o).length],
  ['new Array(1000)', 100, () => { let t = 0; for (let i = 0; i < 100; i++) t += new Array(1000).length; return t; }],
  ['Object.keys 3', 100, () => { let t = 0; for (let i = 0; i < 100; i++) t += Object.keys(small).length; return t; }],
  ['new Array(4)', 100, () => { let t = 0; for (let i = 0; i < 100; i++) t += new Array(4).length; return t; }],
];
for (const [name, n, f] of cases) { for (let i = 0; i < 300; i++) sink += f(); let b = 1e18; for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < 100; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 100 * 1e6 / n); } console.log(name + '\t' + b.toFixed(1)); }
if (sink === 0.5) console.log(sink);
