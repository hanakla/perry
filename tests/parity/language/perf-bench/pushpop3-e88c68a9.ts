// perry-test: run-timeout=100
const N = 2000; let sink = 0;
interface P { x: number }
const objs: P[] = []; for (let i = 0; i < N; i++) objs.push({ x: i });
class Sub extends Array<number> {}
function holder(a: any[]): { add: (v: any) => number; clear: () => void; size: () => number } { return { add: (v) => a.push(v), clear: () => { a.length = 0; }, size: () => a.length }; }
function numHolder(): { add: (v: number) => number; clear: () => void } { const a: number[] = []; return { add: (v) => a.push(v), clear: () => { a.length = 0; } }; }
function resetHolder(): { add: (v: number) => number; clear: () => void } { let a: number[] = []; return { add: (v) => a.push(v), clear: () => { a = []; } }; }
function objHolder(): { add: (v: P) => number; clear: () => void } { const a: P[] = []; return { add: (v) => a.push(v), clear: () => { a.length = 0; } }; }
const nums = numHolder(), fresh = resetHolder(), os = objHolder();
const sub = holder(new Sub()), named = holder(Object.assign([] as number[], { tag: 1 }));
let mod: number[] = []; let modO: P[] = [];
function make(i: number): number { if (i < 0) mod = []; return i; }
function makeO(i: number): P { if (i < 0) modO = []; return { x: i }; }
const cases: [string, () => number][] = [
  ['captured, numbers', () => { nums.clear(); let t = 0; for (let i = 0; i < N; i++) t = nums.add(i); return t; }],
  ['captured and reassigned, growing, numbers', () => { fresh.clear(); let t = 0; for (let i = 0; i < N; i++) t = fresh.add(i); return t; }],
  ['captured, objects', () => { os.clear(); let t = 0; for (let i = 0; i < N; i++) t = os.add(objs[i]); return t; }],
  ['argument is a call, module, numbers', () => { mod.length = 0; for (let i = 0; i < N; i++) mod.push(make(i)); return mod.length; }],
  ['argument is a call, module, new objects', () => { modO.length = 0; for (let i = 0; i < N; i++) modO.push(makeO(i)); return modO.length; }],
  ['captured, NaN into number[]', () => { nums.clear(); let t = 0; for (let i = 0; i < N; i++) t = nums.add(NaN); return t; }],
  ['captured Array subclass', () => { sub.clear(); for (let i = 0; i < N; i++) sub.add(i); return sub.size(); }],
  ['captured array with a named property', () => { named.clear(); for (let i = 0; i < N; i++) named.add(i); return named.size(); }],
];
for (const [name, f] of cases) { for (let i = 0; i < 200; i++) sink += f(); let b = 1e9; for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 40; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 40 * 1000); } console.log(name + '\t' + b.toFixed(2)); }
console.log('sink\t' + sink);
