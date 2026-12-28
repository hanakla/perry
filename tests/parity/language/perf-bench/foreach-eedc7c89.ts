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
const N = 2000;
const numbers: number[] = Array.from({ length: N }, (_, i) => i);
const map = new Map<number, number>(numbers.map((v) => [v, v]));
const set = new Set<number>(numbers);
const self = { base: 1 };
measure("array.forEach", N, () => { let t = 0; numbers.forEach((v) => { t += v; }); return t; });
measure("map.forEach", N, () => { let t = 0; map.forEach((v) => { t += v; }); return t; });
measure("set.forEach", N, () => { let t = 0; set.forEach((v) => { t += v; }); return t; });
measure("map.forEach(callback, thisArg)", N, () => { let t = 0; map.forEach(function (this: { base: number }, v) { t += v + this.base; }, self); return t; });
measure("map.forEach (v, k, m)", N, () => { let t = 0; map.forEach((v, k, m) => { t += v + k + m.size; }); return t; });
measure("map.forEach(Math.abs)", N, () => { map.forEach(Math.abs); return 1; });
if (sink === 0.5) console.log(sink);
export {};
