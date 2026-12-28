// perry-test: run-timeout=100
const N = 2000; let sink = 0; const s: Map<string, string> = new Map(); for (let i = 0; i < 1000; i++) s.set("k" + i, "value" + i);
const g = (s: Map<string, string>): number => { let t = 0; for (const [k, v] of s) t += v.length; return t; };
const f = (): number => { let t = 0; for (let r = 0; r < 2; r++) t += g(s); return t; };
for (let r = 0; r < 200; r++) sink += f(); let b = 1e9; const end = performance.now() + 250; while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 20; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); } console.log(b.toFixed(2) + " ns"); if (sink === 0.5) console.log(sink);
