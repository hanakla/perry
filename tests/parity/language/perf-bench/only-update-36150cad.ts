// perry-test: run-timeout=100
// One form per file: a module inlines hot calls within one shared budget, so a
// second loop in the same file can take the copy this one is measured with.
const N = 2000;
const tuples: [number, number, number][] = [];
for (let i = 0; i < N; i++) tuples.push([i, i + 1, i + 2]);
function four(a: any, b: any, c: any, d: any): number {
  return a + b + c + (typeof d === "number" ? d : 1);
}
function update(): number {
  let t = 0;
  let k = 0;
  for (let i = 0; i < N; i++) t += four(...tuples[i], k++);
  return t + k;
}
let sink = 0;
function measure(name: string, run: () => number): void {
  for (let r = 0; r < 200; r++) sink += run();
  let best = 1e9;
  const end = performance.now() + 1000;
  while (performance.now() < end) {
    const start = performance.now();
    for (let r = 0; r < 20; r++) sink += run();
    best = Math.min(best, ((performance.now() - start) / 20 / N) * 1e6);
  }
  console.log(name, best.toFixed(2), "ns");
}
measure("f(...x, i++)", update);
if (sink === 0.5) console.log(sink);
export {};
