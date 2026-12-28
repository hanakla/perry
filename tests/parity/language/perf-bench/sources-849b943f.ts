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
const own = { *[Symbol.iterator](): Generator<number> { yield 1; yield 2; yield 3; } };
const holey: any[] = [1, , 3];
const call = (x: any) => (): number => { const f: (a?: any, b?: any, c?: any) => number = (a, b, c) => (a === undefined ? 0 : 1) + (b === undefined ? 0 : 1) + (c === undefined ? 0 : 1); let t = 0; for (let i = 0; i < N; i++) t += f(...(x as [any, any, any])); return t; };
const first = (x: any) => (): number => { const f: (a?: any, b?: any, c?: any) => number = (a, b, c) => (a === undefined ? 0 : 1) + (b === undefined ? 0 : 1) + (c === undefined ? 0 : 1); let t = 0; for (let i = 0; i < N; i++) t += f(i, ...(x as [any, any])); return t; };
const through = (x: any[], f: (...a: any[]) => number): number => f(...x);
const parameter = (x: any) => (): number => { const f = (a: any, b: any, c: any): number => (a === undefined ? 0 : 1) + (c === undefined ? 0 : 1); let t = 0; for (let i = 0; i < N; i++) t += through(x, f); return t; };
const captured = (x: any) => (): number => { let seen = 0; const f = (a: any, b: any, c: any): void => { seen += c === undefined ? 1 : 2; }; for (let i = 0; i < N; i++) f(...(x as [any, any, any])); return seen; };
const sources: [string, any][] = [["a(3)", numbers(3)], ["a(0)", []], ["a(1)", numbers(1)], ["a(1000)", numbers(1000)], ["objects(3)", objects(3)], ["mixed(3)", mixed(3)], ["holey", holey], ["Set", new Set([1, 2, 3])], ["iterable", own], ["string", "abc"], ["Uint8Array", new Uint8Array([1, 2, 3])]];
for (const [name, x] of sources) {
  measure(`f(...${name})`, N, call(x));
  measure(`f(i, ...${name})`, N, first(x));
  measure(`cb(...${name})`, N, parameter(x));
  measure(`closure f(...${name})`, N, captured(x));
}
if (sink === 0.5) console.log(sink);
export {};
