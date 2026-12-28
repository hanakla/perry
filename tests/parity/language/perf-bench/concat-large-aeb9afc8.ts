// perry-test: run-timeout=100
// Results around and above 16 KiB, which do not go into the open nursery block.
const N = 200; let sink = 0;
const text = (n: number, i: number): string => { let s = String(100000 + i); while (s.length < n) s += "k"; return s; };
const s2k: string[] = [], s7k: string[] = [], s12k: string[] = [], s20k: string[] = [];
for (let i = 0; i < 20; i++) { s2k.push(text(2000, i)); s7k.push(text(7000, i)); s12k.push(text(12000, i)); s20k.push(text(20000, i)); }
const cases: [string, () => number][] = [
  ["<p>${2k}</p>", () => { let t = 0; for (let i = 0; i < N; i++) t += `<p>${s2k[i % 20]}</p>`.length; return t; }],
  ["<p>${12k}</p>", () => { let t = 0; for (let i = 0; i < N; i++) t += `<p>${s12k[i % 20]}</p>`.length; return t; }],
  ["<p>${20k}</p>", () => { let t = 0; for (let i = 0; i < N; i++) t += `<p>${s20k[i % 20]}</p>`.length; return t; }],
  ["${12k}:${12k}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${s12k[i % 20]}:${s12k[(i + 1) % 20]}`.length; return t; }],
  ["${7k}:${7k}:${7k}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${s7k[i % 20]}:${s7k[(i + 1) % 20]}:${s7k[(i + 2) % 20]}`.length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 20; r++) sink += f();
  let b = 1e9; const end = performance.now() + 250;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 3; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 3 * 1e6 / N); }
  console.log(name.padEnd(32) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
