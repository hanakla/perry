// perry-test: run-timeout=100
const N = 2000; let sink = 0; const big: number[] = []; const os: { id: number; n: string }[] = [];
for (let i = 0; i < N; i++) { big.push(1000000 + i * 7919); os.push({ id: i, n: "k" + i }); }
function fp(i: number): string { return `a${i}b`; }
const cases: [string, () => number][] = [
  ["a${big[i]}", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${big[i]}`.charCodeAt(1); return t; }],
  ["${big[i]}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `${big[i]}b`.charCodeAt(1); return t; }],
  ["a${o.id}", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${os[i].id}`.charCodeAt(1); return t; }],
  ["user-${o.id}", () => { let t = 0; for (let i = 0; i < N; i++) t += `user-${os[i].id}`.charCodeAt(1); return t; }],
  ["${o.id}px", () => { let t = 0; for (let i = 0; i < N; i++) t += `${os[i].id}px`.charCodeAt(1); return t; }],
  ["${o.id}${o.n}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${os[i].id}${os[i].n}`.charCodeAt(1); return t; }],
  ["user- + i", () => { let t = 0; for (let i = 0; i < N; i++) t += ("user-" + i).charCodeAt(1); return t; }],
  ["user- + big", () => { let t = 0; for (let i = 0; i < N; i++) t += ("user-" + big[i]).charCodeAt(1); return t; }],
  ["big + px", () => { let t = 0; for (let i = 0; i < N; i++) t += (big[i] + "px").charCodeAt(1); return t; }],
  ["fraction px", () => { let t = 0; for (let i = 0; i < N; i++) t += `${i + 0.25}px`.charCodeAt(1); return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 200; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(28) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
