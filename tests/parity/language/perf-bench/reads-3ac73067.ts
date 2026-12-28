// perry-test: run-timeout=100
const N = 2000;
const objs: { x: number; y: number }[] = []; const tuples: [number, number, number][] = [];
for (let i = 0; i < N; i++) { objs.push({ x: i, y: i + 1 }); tuples.push([i, i + 1, i + 2]); }
const parsed: any = JSON.parse(JSON.stringify({ objs, tuples }));
let sink = 0;
function tup(o: any): number { let t = 0; for (let i = 0; i < o.length; i++) { const p = o[i]; t += p[0] + p[1] + p[2]; } return t; }
function tupN(o: any): number { let t = 0; for (let i = 0; i < N; i++) { const p = o[i]; t += p[0] + p[1] + p[2]; } return t; }
function one(o: any): number { let t = 0; for (let i = 0; i < o.length; i++) { const p = o[i]; t += p[0]; } return t; }
function bare(o: any): number { let t = 0; for (let i = 0; i < o.length; i++) { if (o[i]) t++; } return t; }
function pat(): number { let t = 0; for (let i = 0; i < N; i++) { const { x, y } = objs[i]; t += x + y; } return t; }
function dot(): number { let t = 0; for (let i = 0; i < N; i++) { t += objs[i].x + objs[i].y; } return t; }
function loc(): number { let t = 0; for (let i = 0; i < N; i++) { const o = objs[i]; t += o.x + o.y; } return t; }
function jpat(o: any): number { let t = 0; for (let i = 0; i < N; i++) { const { x, y } = o[i]; t += x + y; } return t; }
function jdot(o: any): number { let t = 0; for (let i = 0; i < N; i++) { t += o[i].x + o[i].y; } return t; }
function rtree(o: any): number { let t = 0; for (let i = 0; i < N; i++) { const p = o[i]; t += p[0] + (p[1] + p[2]); } return t; }
function lets(o: any): number { let t = 0; for (let i = 0; i < N; i++) { const p = o[i]; const a = p[0], b = p[1], c = p[2]; t += a + b + c; } return t; }
function dotp(o: any): number { let t = 0; for (let i = 0; i < N; i++) { const p = o[i]; t += p[0] * p[0] + p[1] * p[1] + p[2] * p[2]; } return t; }
function nan(o: any): number { let t = NaN; for (let i = 0; i < N; i++) { const p = o[i]; t += p[0] + p[1] + p[2]; } return t; }
const cases: [string, () => number][] = [
 ['tup', () => tup(parsed.tuples)], ['tupN', () => tupN(parsed.tuples)], ['one', () => one(parsed.tuples)], ['bare', () => bare(parsed.tuples)],
 ['rtree', () => rtree(parsed.tuples)], ['lets', () => lets(parsed.tuples)], ['dotp', () => dotp(parsed.tuples)], ['pat', pat], ['dot', dot], ['loc', loc], ['jpat', () => jpat(parsed.objs)], ['jdot', () => jdot(parsed.objs)], ['nan', () => (nan(parsed.tuples) ? 1 : 0)]];
for (const [name, f] of cases) { for (let i = 0; i < 200; i++) sink += f(); let b = 1e9; for (let r = 0; r < 25; r++) { const t = performance.now(); for (let i = 0; i < 60; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 60 * 1e6 / N); } console.log(name + '\t' + b.toFixed(2)); }
console.log('sink\t' + sink);
