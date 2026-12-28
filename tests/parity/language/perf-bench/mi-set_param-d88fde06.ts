// perry-test: run-timeout=100
const N = 2000; let sink = 0; const objs: { x: number; y: number }[] = []; const tuples: [number, number, number][] = []; const map = new Map<number, number>(); for (let i = 0; i < N; i++) { objs.push({ x: i, y: i + 1 }); tuples.push([i, i + 1, i + 2]); map.set(i, i); }
const set = new Set<number>(); for (let i = 0; i < N; i++) set.add(i);
function g(s: Set<number>): number { let t = 0; for (const v of s) t += v; return t; } const f = (): number => g(set);
for (let r = 0; r < 200; r++) sink += f(); let b = 1e9; const end = performance.now() + 1500; while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 20; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); } console.log(b.toFixed(2) + " ns"); if (sink === 0.5) console.log(sink);
