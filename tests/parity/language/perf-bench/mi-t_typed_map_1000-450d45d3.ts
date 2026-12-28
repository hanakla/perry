// perry-test: run-timeout=100
const N = 2000; let sink = 0; const m: Map<number, number> = new Map(); for (let i = 0; i < 1000; i++) m.set(i, i);
const f = (): number => { let t = 0; for (let r = 0; r < 2; r++) for (const [k, v] of m) t += k + v; return t; };
for (let r = 0; r < 200; r++) sink += f(); let b = 1e9; const end = performance.now() + 500; while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 20; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); } console.log(b.toFixed(2) + " ns"); if (sink === 0.5) console.log(sink);
