// perry-test: run-timeout=100
// ns per call of Array.from, with and without a function, best of many short batches.
let sink = 0;
const N = 200;
function run(name: string, f: () => any[]): void {
  const body = () => { for (let i = 0; i < N; i++) sink += f().length; };
  const warm = performance.now() + 20;
  while (performance.now() < warm) body();
  let best = 1e9;
  const end = performance.now() + 40;
  while (performance.now() < end) { const t = performance.now(); body(); best = Math.min(best, ((performance.now() - t) * 1e6) / N); }
  console.log(name.padEnd(28) + best.toFixed(1));
}
const numbers = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const double = (x: any): any => x + x;
for (const n of [3, 100]) {
  const list = numbers(n);
  const sources: [string, any][] = [
    ["array", list], ["set", new Set(list)], ["map", new Map(list.map((x) => [x, x] as [number, number]))],
    ["bytes", new Uint8Array(list)], ["floats", new Float64Array(list)], ["buffer", Buffer.from(list)],
    ["string", "abcdefghij".repeat(10).slice(0, n)], ["array-like", { length: n }],
  ];
  for (const [name, source] of sources) {
    run(`${name} ${n}`, () => Array.from(source));
    const mapper = name === "map" ? (pair: any) => pair[0] + pair[1] : double;
    run(`${name} ${n} mapped`, () => Array.from(source, mapper));
  }
}
if (sink === 0.5) console.log(sink);
