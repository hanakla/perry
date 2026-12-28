// perry-test: run-timeout=100
// `push(...a)` onto a list in a property, of a typed, an untyped and a class receiver
const N = 2000; let sink = 0;
const nums: number[][] = [], objs: any[][] = []; const o = { v: 1 };
for (let i = 0; i < N; i++) { nums.push([i, i + 1, i + 2]); objs.push([{ i }, { i }, o]); }
class Queue { items: any[] = []; add(part: any[]): number { return this.items.push(...part); } }
const cases: [string, () => number][] = [
  ["typed o.items.push(...nums)", () => { const h: { items: number[] } = { items: [] }; for (let i = 0; i < N; i++) h.items.push(...nums[i]); return h.items.length; }],
  ["typed o.items.push(...objs)", () => { const h: { items: any[] } = { items: [] }; for (let i = 0; i < N; i++) h.items.push(...objs[i]); return h.items.length; }],
  ["any o.items.push(...nums)", () => { const h: any = { items: [] }; for (let i = 0; i < N; i++) h.items.push(...nums[i]); return h.items.length; }],
  ["this.items.push(...nums)", () => { const q = new Queue(); for (let i = 0; i < N; i++) q.add(nums[i]); return q.items.length; }],
  ["o.items.push(x, ...nums)", () => { const h: { items: any[] } = { items: [] }; for (let i = 0; i < N; i++) h.items.push(i, ...nums[i]); return h.items.length; }],
  ["a.push(...nums), o.items.push(...nums)", () => { const h: { items: number[] } = { items: [] }; const a = h.items; for (let i = 0; i < N; i++) { a.push(...nums[i]); h.items.push(...nums[i]); } return h.items.length; }],
];
for (const [name, f] of cases) { for (let i = 0; i < 60; i++) sink += f(); let b = 1e9; for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 20; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); } console.log(name + "\t" + b.toFixed(1)); }
if (sink === 0.5) console.log(sink);
