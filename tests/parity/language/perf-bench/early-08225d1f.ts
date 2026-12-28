// perry-test: run-timeout=100
// Functions that are first called before the class is declared, where they throw, and then in loops.
const t = (f: () => any): string => { try { return String(f()); } catch (e) { return (e as Error).name; } };
const into: any[] = [];
const early = [t(() => kept(1)), t(() => local(1)), t(() => through(1)), t(() => statics(1)), t(() => only(1))];
class Point { static made = 0; x: number; y: number; constructor(x: number, y: number) { this.x = x; this.y = y; } sum() { return this.x + this.y; } }
function make(x: number, y: number): Point { return new Point(x, y); }
function kept(n: number): number { for (let i = 0; i < n; i++) into[i & 63] = make(i, 3); return into[3 % n].sum(); }
function local(n: number): number { let s = 0; for (let i = 0; i < n; i++) { const p = new Point(i & 7, 3); s += p.sum(); } return s; }
function through(n: number): number { let s = 0; for (let i = 0; i < n; i++) s += make(i & 7, 3).sum(); return s; }
function statics(n: number): number { for (let i = 0; i < n; i++) Point.made += i & 1; return Point.made; }
function only(n: number): number { let s = 0; for (let i = 0; i < n; i++) if ({ i } instanceof Point) s++; return s; }
const N = 2_000_000; let sink = 0;
for (const [name, f] of [["kept", kept], ["local", local], ["through", through], ["statics", statics], ["instanceof", only]] as [string, (n: number) => number][]) {
  let best = Infinity;
  for (let r = 0; r < 12; r++) { const s = performance.now(); sink += f(N); best = Math.min(best, performance.now() - s); }
  console.log(`${name} ${((best * 1e6) / N).toFixed(3)} ns`);
}
console.log("sink", sink, early.join());
