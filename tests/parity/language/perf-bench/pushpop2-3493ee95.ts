// perry-test: run-timeout=100
const N = 2000; let sink = 0;
interface P { x: number; y: number }
const objs: P[] = []; for (let i = 0; i < N; i++) objs.push({ x: i, y: i + 1 });
const full: number[] = []; for (let i = 0; i < N; i++) full.push(i);
const reused: number[] = []; const reusedO: P[] = []; const lenA: number[] = []; const lenO: P[] = [];
class Pool { items: P[] = []; nums: number[] = []; 
  put(p: P): void { this.items.push(p); } take(): P | undefined { return this.items.pop(); }
  round(): number { let t = 0; for (let i = 0; i < N; i++) this.items.push(objs[i]); while (this.items.length) t += this.items.pop()!.x; return t; }
  roundN(): number { let t = 0; for (let i = 0; i < N; i++) this.nums.push(i); while (this.nums.length) t += this.nums.pop()!; return t; }
  roundM(): number { let t = 0; for (let i = 0; i < N; i++) this.put(objs[i]); for (let i = 0; i < N; i++) t += this.take()!.x; return t; } }
const pool = new Pool();
function pushTo(a: number[], n: number): number { a.length = 0; for (let i = 0; i < n; i++) a.push(i); let t = 0; while (a.length) t += a.pop()!; return t; }
function copyTo(from: number[], a: number[]): number { a.length = 0; for (let i = 0; i < from.length; i++) a.push(from[i]); return a.length; }
function makeCaptured(): () => number { const st: number[] = []; const add = (v: number): void => { st.push(v); }; const take = (): number => st.pop()!; return () => { let t = 0; for (let i = 0; i < N; i++) add(i); for (let i = 0; i < N; i++) t += take(); return t; }; }
const cap = makeCaptured(); const param: number[] = []; const empty: P[] = []; const parts: P[] = [];
const cases: [string, () => number][] = [
  ['param push,pop', () => pushTo(param, N)],
  ['param copy num', () => copyTo(full, param)],
  ['module copy num', () => { lenA.length = 0; for (let i = 0; i < N; i++) lenA.push(full[i]); return lenA.length; }],
  ['captured push,pop', () => cap()],
  ['other field push,pop', () => { let t = 0; for (let i = 0; i < N; i++) pool.items.push(objs[i]); while (pool.items.length) t += pool.items.pop()!.x; return t; }],
  ['push literal, drain', () => { let t = 0; for (let i = 0; i < N; i++) parts.push({ x: i, y: 1 }); while (parts.length) t += parts.pop()!.x; return t; }],
  ['push consumed value', () => { let t = 0; param.length = 0; for (let i = 0; i < N; i++) t += param.push(i); return t; }],
  ['pop empty ??', () => { let t = 0; for (let i = 0; i < N; i++) t += (empty.pop() ?? objs[0]).y; return t; }],
  ['length=0 only', () => { param.length = 0; param.push(1); param.length = 0; return 1; }],
  ['small arrays 4', () => { let t = 0; for (let i = 0; i < 500; i++) { const a: number[] = []; a.push(i); a.push(1); a.push(2); a.push(3); t += a.pop()! + a.length; } return t; }],
  ['small arrays 3 args', () => { let t = 0; for (let i = 0; i < 500; i++) { const a: number[] = []; a.push(i, 1, 2); t += a.length; } return t; }],
];
for (const [name, f] of cases) { for (let i = 0; i < 300; i++) sink += f(); let b = 1e9; for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < 60; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 60 * 1000); } console.log(name + '\t' + b.toFixed(2)); }
console.log('sink\t' + sink);
