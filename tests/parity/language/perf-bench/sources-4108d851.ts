// perry-test: run-timeout=100
let sink = 0;
function measure(name: string, count: number, run: () => number): void {
  for (let r = 0; r < 30; r++) sink += run();
  let best = 1e18;
  const end = performance.now() + 250;
  while (performance.now() < end) {
    const start = performance.now();
    for (let r = 0; r < 5; r++) sink += run();
    best = Math.min(best, ((performance.now() - start) * 1e6) / 5 / count);
  }
  console.log(name, best.toFixed(2), "ns");
}
const numbers = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const objects = (n: number): any[] => Array.from({ length: n }, (_, i) => ({ i }));
const mixed = (n: number): any[] => Array.from({ length: n }, (_, i) => (i % 3 === 0 ? i : i % 3 === 1 ? "s" + i : { i }));
const N = 500;
class Point { x: number; y: number; constructor(x: number, y: number) { this.x = x; this.y = y; } }
class Getter { get x(): number { return 1; } get y(): number { return 2; } }
const list = (f: (i: number) => any): any[] => Array.from({ length: N }, (_, i) => f(i));
const read = (rows: any[]) => (): number => { let t = 0; for (let i = 0; i < rows.length; i++) { const { x, y } = rows[i]; t += x === undefined ? 1 : x + y; } return t; };
const length = (rows: any[]) => (): number => { let t = 0; for (let i = 0; i < rows.length; i++) { const { length } = rows[i]; t += length === undefined ? 1 : length; } return t; };
const nothing = (rows: any[]) => (): number => { let t = 0; for (let i = 0; i < rows.length; i++) { const {} = rows[i]; t += i; } return t; };
const nested = (rows: any[]) => (): number => { let t = 0; for (let i = 0; i < rows.length; i++) { const { p: { x, y } } = rows[i]; t += x + y; } return t; };
const rest = (rows: any[]) => (): number => { let t = 0; for (let i = 0; i < rows.length; i++) { const { x, ...o } = rows[i]; t += x + o.y; } return t; };
const branch = (rows: any[]) => (): number => { let t = 0; for (let i = 0; i < rows.length; i++) { const { x, name } = rows[i]; if (name === "n7") t += x; } return t; };
const typed = (rows: Point[]) => (): number => { let t = 0; for (const { x, y } of rows) t += x + y; return t; };
const thrown = (rows: any[]) => (): number => { let t = 0; for (let i = 0; i < rows.length; i++) { try { const { x } = rows[i]; t += x; } catch { t++; } } return t; };
const literal = list((i) => ({ x: i, y: i + 1, name: "n" + i }));
measure("{ x, y } = object literal", N, read(literal));
measure("{ x, y } = class instance", N, read(list((i) => new Point(i, i))));
measure("{ x, y } = class instance, typed", N, typed(list((i) => new Point(i, i))));
measure("{ x, y } = getters", N, read(list(() => new Getter())));
measure("{ x, y } = Proxy", N, read(list((i) => new Proxy({ x: i, y: i }, {}))));
measure("{ x, y } = number", N, read(list((i) => i)));
measure("{ x, y } = objects and class instances", N, read(list((i) => (i % 2 ? { x: i, y: i } : new Point(i, i)))));
measure("{ length } = array", N, length(list(() => [1, 2, 3])));
measure("{ length } = string", N, length(list((i) => "s" + i)));
measure("{ length } = function", N, length(list(() => (a: any) => a)));
measure("{} = object literal", N, nothing(literal));
measure("{ p: { x, y } } = object literal", N, nested(list((i) => ({ p: { x: i, y: i } }))));
measure("{ x, ...o } = object literal", N, rest(list((i) => ({ x: i, y: i }))));
measure('{ x, name } = object literal; if (name === "n7")', N, branch(literal));
measure("{ x } = null, caught", N, thrown(list(() => null)));
if (sink === 0.5) console.log(sink);
export {};
