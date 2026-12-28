// perry-test: run-timeout=100
// one value pushed onto a list that grows from empty: does it matter whether `length` is read in between?
const N = 4000; let sink = 0;
const objs: { i: number }[] = []; for (let i = 0; i < N; i++) objs.push({ i });
class Bag { nums: number[] = []; list: { i: number }[] = [];
  addNum(v: number): void { this.nums.push(v); } addObj(v: { i: number }): void { this.list.push(v); } }
const cases: [string, () => number][] = [
  ["local.push(i)", () => { const a: number[] = []; for (let i = 0; i < N; i++) a.push(i); return a.length; }],
  ["o.items.push(i)", () => { const h: { items: number[] } = { items: [] }; for (let i = 0; i < N; i++) h.items.push(i); return h.items.length; }],
  ["o.items.push(i), length read", () => { const h: { items: number[] } = { items: [] }; let t = 0; for (let i = 0; i < N; i++) { h.items.push(i); t += h.items.length; } return t; }],
  ["this.nums.push(i)", () => { const b = new Bag(); for (let i = 0; i < N; i++) b.addNum(i); return b.nums.length; }],
  ["this.nums.push(i), length read", () => { const b = new Bag(); let t = 0; for (let i = 0; i < N; i++) { b.addNum(i); t += b.nums.length; } return t; }],
  ["this.list.push(obj)", () => { const b = new Bag(); for (let i = 0; i < N; i++) b.addObj(objs[i]); return b.list.length; }],
];
for (const [name, f] of cases) { for (let i = 0; i < 30; i++) sink += f(); let b = 1e9; for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 10; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); } console.log(name + "\t" + b.toFixed(1)); }
if (sink === 0.5) console.log(sink);
