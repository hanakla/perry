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
const cases: [string, () => number][] = [
  ['push then pop', () => { const a: number[] = []; for (let i = 0; i < N; i++) a.push(i); let t = 0; while (a.length) t += a.pop()!; return t; }],
  ['grow push num', () => { const a: number[] = []; for (let i = 0; i < N; i++) a.push(i); return a.length; }],
  ['grow push obj', () => { const a: P[] = []; for (let i = 0; i < N; i++) a.push(objs[i]); return a.length; }],
  ['length=0 + push num', () => { lenA.length = 0; for (let i = 0; i < N; i++) lenA.push(i); return lenA.length; }],
  ['length=0 + push obj', () => { lenO.length = 0; for (let i = 0; i < N; i++) lenO.push(objs[i]); return lenO.length; }],
  ['reused push,pop num', () => { let t = 0; for (let i = 0; i < N; i++) reused.push(i); while (reused.length) t += reused.pop()!; return t; }],
  ['reused push,pop obj', () => { let t = 0; for (let i = 0; i < N; i++) reusedO.push(objs[i]); while (reusedO.length) t += reusedO.pop()!.x; return t; }],
  ['alternate push,pop', () => { let t = 0; for (let i = 0; i < N; i++) { reused.push(i); t += reused.pop()!; } return t; }],
  ['pop for (slice)', () => { const a = full.slice(); let t = 0; for (let i = 0; i < N; i++) t += a.pop()!; return t; }],
  ['slice only', () => { const a = full.slice(); return a.length; }],
  ['pop while (slice)', () => { const a = full.slice(); let t = 0; while (a.length) t += a.pop()!; return t; }],
  ['pop while >0 (slice)', () => { const a = full.slice(); let t = 0; while (a.length > 0) t += a.pop()!; return t; }],
  ['field obj', () => pool.round()],
  ['field num', () => pool.roundN()],
  ['field methods obj', () => pool.roundM()],
  ['push 3 args', () => { lenA.length = 0; for (let i = 0; i < N; i++) lenA.push(i, i, i); return lenA.length; }],
  ['dfs stack', () => { const st: number[] = [1]; let t = 0; while (st.length) { const v = st.pop()!; t += v; if (v < 1000) { st.push(v * 2); st.push(v * 2 + 1); } } return t; }],
];
for (const [name, f] of cases) { for (let i = 0; i < 300; i++) sink += f(); let b = 1e9; for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < 60; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 60 * 1000); } console.log(name + '\t' + b.toFixed(2)); }
console.log('sink\t' + sink);
