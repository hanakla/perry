// perry-test: run-timeout=100
const N = 2000; let sink = 0; const big: number[] = []; const os: { id: number; n: string }[] = [];
for (let i = 0; i < N; i++) { big.push(1000000 + i * 7919); os.push({ id: i, n: "k" + i }); }
function fp(i: number): string { return `a${i}b`; }
const cases: [string, () => number][] = [
  ["inline big", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${1000000 + i * 7919}b`.length; return t; }],
  ["big[i]", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${big[i]}b`.length; return t; }],
  ["plus big[i]", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a" + big[i] + "b").length; return t; }],
  ["o.id", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${os[i].id}b`.length; return t; }],
  ["param", () => { let t = 0; for (let i = 0; i < N; i++) t += fp(i).length; return t; }],
  ["${o.n}-${o.id}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${os[i].n}-${os[i].id}`.length; return t; }],
  ["${o.n}=${o.id};", () => { let t = 0; for (let i = 0; i < N; i++) t += `${os[i].n}=${os[i].id};`.charCodeAt(2); return t; }],
  ["neg", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${-i}b`.charCodeAt(2); return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 200; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(28) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
