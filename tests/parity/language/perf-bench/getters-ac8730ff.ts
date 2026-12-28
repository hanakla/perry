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
// The program gives an array element a getter, so a direct read needs a fully dense array.
const withGetter: any[] = [1, 2, 3];
Object.defineProperty(withGetter, 5, { get() { return 6; } });
console.log([...withGetter].length > 0 ? "getter" : "");
const N = 500;
function four(a: any, b: any, c: any, d: any): number { return (a === undefined ? 0 : 1) + (b === undefined ? 0 : 1) + (c === undefined ? 0 : 1) + (d === undefined ? 0 : 1); }
class Target { m(a: any, b: any, c: any, d: any): number { return (a === undefined ? 0 : 1) + (d === this ? 2 : 1); } }
const target = new Target();
class Caller { x: any; run(x: any): number { let t = 0; for (let i = 0; i < N; i++) t += target.m(...(x as [any, any, any]), this as any); return t; } }
const caller = new Caller();
const update = (x: any) => (): number => { let t = 0, k = 0; for (let i = 0; i < N; i++) t += four(...(x as [any, any, any]), k++); return t + k; };
const value = (x: any) => (): number => { let t = 0; for (let i = 0; i < N; i++) t += four(...(x as [any, any, any]), 1); return t; };
const plain = (x: any) => (): number => { let t = 0; for (let i = 0; i < N; i++) t += four(...(x as [any, any, any, any])); return t; };
const fresh = (x: any) => (): number => { let t = 0; for (let i = 0; i < N; i++) t += four(...(x as [any, any, any]), { i }); return t; };
const own = { *[Symbol.iterator](): Generator<number> { yield 1; yield 2; yield 3; } };
const holey: any[] = [1, , 3];
const sources: [string, any][] = [["a(3)", numbers(3)], ["a(0)", []], ["a(1)", numbers(1)], ["a(1000)", numbers(1000)], ["objects(3)", objects(3)], ["mixed(3)", mixed(3)], ["holey", holey], ["Set", new Set([1, 2, 3])], ["iterable", own], ["string", "abc"], ["Uint8Array", new Uint8Array([1, 2, 3])]];
for (const [name, x] of sources) {
  measure(`f(...${name}, i++)`, N, update(x));
  measure(`f(...${name}, 1)`, N, value(x));
  measure(`f(...${name})`, N, plain(x));
  measure(`f(...${name}, {})`, N, fresh(x));
  measure(`o.m(...${name}, this)`, N, () => caller.run(x));
}
measure("f(...getter, 1)", N, value(withGetter));
if (sink === 0.5) console.log(sink);
export {};
