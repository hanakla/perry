// perry-test: run-timeout=100
const N = 2000; let sink = 0; const K: any = ['a', 'v', 'w'];
class Nums { a = 0; v = 0; w = 0; }
class Any3 { a: any = null; v: any = null; w: any = null; }
const nums: any[] = [], anys: any[] = [], bags: any[] = [], lits: any[] = [];
for (let i = 0; i < N; i++) { nums.push(new Nums()); anys.push(new Any3()); const b: any = {}; for (let j = 0; j < 12; j++) b['p' + j] = null; bags.push(b); lits.push({ a: 1, v: { x: 1 }, w: 'q' }); }
const P: any = ['p1', 'p11'];
const cases: [string, () => void][] = [
  ['number over a number field', () => { for (let i = 0; i < N; i++) nums[i][K[i % 3]] = i; }],
  ['number over an any field', () => { for (let i = 0; i < N; i++) anys[i][K[i % 3]] = i; }],
  ['number over a literal property', () => { for (let i = 0; i < N; i++) lits[i][K[i % 3]] = i; }],
  ['number over an added key', () => { for (let i = 0; i < N; i++) bags[i][P[i & 1]] = i; }],
  ['boolean over an added key', () => { for (let i = 0; i < N; i++) bags[i][P[i & 1]] = (i & 2) === 0; }],
  ['object over an any field', () => { for (let i = 0; i < N; i++) anys[i][K[i % 3]] = K; }],
];
for (const [name, f] of cases) { for (let i = 0; i < 200; i++) f(); let b = 1e9; for (let r = 0; r < 25; r++) { const t = performance.now(); for (let i = 0; i < 25; i++) f(); b = Math.min(b, (performance.now() - t) / 25 * 1e6 / N); } sink += nums[1].a; console.log(name + '\t' + b.toFixed(2)); }
if (sink === 0.5) console.log(sink);
