// perry-test: run-timeout=100
// A module with an import and exports, in no cycle; each class is declared before it is used.
import { scale } from "./scale.ts";
export class Point { static made = 0; x: number; y: number; constructor(x: number, y: number) { this.x = x; this.y = y; } sum() { return this.x + this.y; } }
export function make(x: number, y: number): Point { return new Point(x, y); }
export function kept(n: number, into: Point[]): number { for (let i = 0; i < n; i++) into[i & 63] = make(i, scale); return into[3].sum(); }
export function local(n: number): number { let s = 0; for (let i = 0; i < n; i++) { const p = new Point(i & 7, scale); s += p.sum(); } return s; }
export function through(n: number): number { let s = 0; for (let i = 0; i < n; i++) s += make(i & 7, scale).sum(); return s; }
export function statics(n: number): number { for (let i = 0; i < n; i++) Point.made += i & 1; return Point.made; }
const N = 2_000_000; let sink = 0; const into: Point[] = [];
for (const [name, f] of [["kept", (n: number) => kept(n, into)], ["local", local], ["through", through], ["statics", statics]] as [string, (n: number) => number][]) {
  let best = Infinity;
  for (let r = 0; r < 12; r++) { const t = performance.now(); sink += f(N); best = Math.min(best, performance.now() - t); }
  console.log(`${name} ${((best * 1e6) / N).toFixed(3)} ns`);
}
console.log("sink", sink);
