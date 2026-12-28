// perry-test: run-timeout=100
const N = 500; let sink = 0; const end_: any = { value: undefined, done: true }; const s: any = { [Symbol.iterator]() { return { next() { return end_; } }; } };
const g = (s: any): number => { let t = 0; for (const v of s) t += v; return t; };
const f = (): number => { let t = 0; for (let r = 0; r < N; r++) t += g(s); return t; };
for (let r = 0; r < 200; r++) sink += f(); let b = 1e9; const end = performance.now() + 250; while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 20; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); } console.log(b.toFixed(2) + " ns"); if (sink === 0.5) console.log(sink);
