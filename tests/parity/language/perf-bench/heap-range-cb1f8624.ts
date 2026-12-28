// perry-test: run-timeout=100
const N = 2000; let sink = 0;
interface P { x: number; y: number }
const objs: P[] = []; for (let i = 0; i < N; i++) objs.push({ x: i, y: i + 1 });
const nums: number[] = []; for (let i = 0; i < N; i++) nums.push(i);
const small: number[][] = []; for (let i = 0; i < N; i++) small.push([i, i + 1, i + 2]);
const words: any[] = []; for (let i = 0; i < N; i++) words.push('w' + i);
const anyNums: any = nums.slice(); const anyObjs: any = objs.slice(); const mixed: any = words.slice();
const flags: boolean[] = []; for (let i = 0; i < N; i++) flags.push(false);
function fillAny(a: any, from: any): number { for (let i = 0; i < N; i++) a[i] = from[i]; return a.length; }
function append(): number { const a: number[] = []; for (let i = 0; i < N; i++) a[a.length] = i; return a.length; }
class Box { items: P[] = []; nums: number[] = []; vals: any[] = words.slice();
  addAll(): number { this.items.length = 0; for (let i = 0; i < N; i++) this.items.push(objs[i]); return this.items.length; }
  addNums(): number { this.nums.length = 0; for (let i = 0; i < N; i++) this.nums.push(i); return this.nums.length; }
  set(i: number, v: any): void { this.vals[i] = v; } }
const box = new Box();
const stack: number[] = [];
function drain(a: number[]): number { let t = 0; for (let i = 0; i < N; i++) a.push(i); while (a.length) t += a.pop()!; return t; }
function sum(a: number[]): number { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; }
function grow(a: number[]): void { for (let i = 0; i < 40; i++) a.push(i); }
const cases: [string, () => number][] = [
  ['any array, a[i] = number', () => fillAny(anyNums, nums)],
  ['any array, a[i] = object', () => fillAny(anyObjs, objs)],
  ['any array, a[i] = string', () => fillAny(mixed, words)],
  ['number[], a[i] = number', () => { for (let i = 0; i < N; i++) nums[i] = i; return nums[7]; }],
  ['boolean[], a[i] = boolean', () => { for (let i = 0; i < N; i++) flags[i] = (i & 1) === 0; return flags[2] ? 1 : 0; }],
  ['object field, this.vals[i] = v', () => { for (let i = 0; i < N; i++) box.set(i, words[i]); return box.vals.length; }],
  ['swap [p[0], p[1]] = [p[1], p[0]]', () => { const p = [1, 2]; for (let i = 0; i < N; i++) { [p[0], p[1]] = [p[1], p[0]]; } return p[0] - p[1]; }],
  ['append a[a.length] = v', append],
  ['class field push, objects', () => box.addAll()],
  ['class field push, numbers', () => box.addNums()],
  ['push then pop, parameter', () => drain(stack)],
  ['includes on small arrays', () => { let t = 0; for (let i = 0; i < N; i++) if (small[i].includes(i + 2)) t++; return t; }],
  ['indexOf on small arrays', () => { let t = 0; for (let i = 0; i < N; i++) t += small[i].indexOf(i + 1); return t; }],
  ['forEach on small arrays', () => { let t = 0; for (let i = 0; i < N; i++) small[i].forEach((v) => { t += v; }); return t; }],
  ['map on small arrays', () => { let t = 0; for (let i = 0; i < N; i++) t += small[i].map((v) => v + 1).length; return t; }],
  ['reduce on small arrays', () => { let t = 0; for (let i = 0; i < N; i++) t += small[i].reduce((s, v) => s + v, 0); return t; }],
  ['slice on small arrays', () => { let t = 0; for (let i = 0; i < N; i++) t += small[i].slice(1).length; return t; }],
  ['sum of an array grown elsewhere', () => { let t = 0; for (let i = 0; i < 50; i++) { const a = [1, 2]; grow(a); t += sum(a); } return t; }],
];
for (const [name, f] of cases) { for (let i = 0; i < 300; i++) sink += f(); let b = 1e9; for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < 60; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 60 * 1000); } console.log(name + '\t' + b.toFixed(2)); }
console.log('sink\t' + sink);
