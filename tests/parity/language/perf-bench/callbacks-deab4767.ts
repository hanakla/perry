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
const N = 1000;
const numbers: number[] = Array.from({ length: N }, (_, i) => (i * 7919) % 1000);
const objects: { v: number }[] = Array.from({ length: N }, (_, i) => ({ v: (i * 7919) % 1000 }));
const four: number[] = [3, 1, 4, 2];
const floats = new Float64Array(numbers);
const bytes = new Uint8Array(N).map((_, i) => i & 255);
const anyNumbers: any = numbers;
const map = new Map<number, number>(numbers.map((v, i) => [i, v]));
const set = new Set<number>(Array.from({ length: N }, (_, i) => i));
const large: number[] = Array.from({ length: 100000 }, (_, i) => (i * 7919) % 100003);
const largeFloats = new Float64Array(large);
const anyFloats: any = floats;
function named(v: number): number { return v + 1; }
function withRest(v: number, ...rest: any[]): number { return v + rest.length; }
const adder = { base: 1, add(this: { base: number }, v: number): number { return v + this.base; } };
const bound = adder.add.bind(adder);
const repeat = (times: number, f: () => number) => (): number => { let t = 0; for (let r = 0; r < times; r++) t += f(); return t; };

measure("forEach arrow, 1000", N, () => { let t = 0; numbers.forEach((v) => { t += v; }); return t; });
measure("forEach arrow, 4", 4 * 250, repeat(250, () => { let t = 0; four.forEach((v) => { t += v; }); return t; }));
measure("map arrow, 1000", N, () => numbers.map((v) => v + 1).length);
measure("map arrow, 4", 4 * 250, repeat(250, () => four.map((v) => v + 1).length));
measure("map function, 1000", N, () => numbers.map(named).length);
measure("map bound, 1000", N, () => numbers.map(bound).length);
measure("map with rest, 1000", N, () => numbers.map(withRest).length);
measure("filter(Boolean), 1000", N, () => numbers.filter(Boolean).length);
measure("map(Number), 1000", N, () => numbers.map(Number).length);
measure("map(String), 1000", N, () => numbers.map(String).length);
measure("map(Math.abs), 1000", N, () => numbers.map(Math.abs).length);
measure("forEach of 5 parameters, 1000", N, () => { let t = 0; numbers.forEach(function (a: any, b: any, c: any, d?: any, e?: any) { t += a + (d === undefined ? 0 : 1) + (e === undefined ? 0 : 1); } as any); return t; });
measure("forEach function with arguments, 1000", N, () => { let t = 0; numbers.forEach(function () { t += arguments.length; }); return t; });
measure("Map.forEach arrow, 1000", N, () => { let t = 0; map.forEach((v) => { t += v; }); return t; });
measure("Set.forEach arrow, 1000", N, () => { let t = 0; set.forEach((v) => { t += v; }); return t; });
measure("map (v, i, a), 1000", N, () => numbers.map((v, i, a) => v + i + a.length).length);
measure("filter arrow, 1000", N, () => numbers.filter((v) => v > 500).length);
measure("reduce arrow, 1000", N, () => numbers.reduce((a, v) => a + v, 0));
measure("reduceRight arrow, 1000", N, () => numbers.reduceRight((a, v) => a + v, 0));
measure("find arrow, 1000", N, () => numbers.find((v) => v === -1) ?? 0);
measure("findIndex arrow, 1000", N, () => numbers.findIndex((v) => v === -1));
measure("some arrow, 1000", N, () => (numbers.some((v) => v === -1) ? 1 : 0));
measure("every arrow, 1000", N, () => (numbers.every((v) => v >= 0) ? 1 : 0));
measure("flatMap arrow, 1000", N, () => numbers.flatMap((v) => v).length);
measure("map objects, 1000", N, () => objects.map((o) => o.v).length);
measure("sort numbers, 1000", N, () => numbers.slice().sort((a, b) => a - b)[0]);
measure("sort numbers, 4", 4 * 250, repeat(250, () => four.slice().sort((a, b) => a - b)[0]));
measure("sort objects, 1000", N, () => objects.slice().sort((a, b) => a.v - b.v)[0].v);
measure("sort numbers, 100000", 100000, () => large.slice().sort((a, b) => a - b)[0]);
measure("Float64Array sort, 100000", 100000, () => largeFloats.slice().sort((a, b) => a - b)[0]);
measure("toSorted numbers, 1000", N, () => numbers.toSorted((a, b) => a - b)[0]);
measure("Float64Array forEach, 1000", N, () => { let t = 0; floats.forEach((v) => { t += v; }); return t; });
measure("Float64Array map, 1000", N, () => floats.map((v) => v + 1).length);
measure("Float64Array reduce, 1000", N, () => floats.reduce((a, v) => a + v, 0));
measure("Float64Array sort, 1000", N, () => floats.slice().sort((a, b) => a - b)[0]);
measure("Uint8Array map, 1000", N, () => bytes.map((v) => v + 1).length);
measure("Uint8Array filter, 1000", N, () => bytes.filter((v) => v > 128).length);
measure("Array.prototype.map.call, 1000", N, () => Array.prototype.map.call(anyNumbers, (v: number) => v + 1).length);
measure("untyped receiver map, 1000", N, () => anyNumbers.map((v: number) => v + 1).length);
measure("untyped typed array map, 1000", N, () => anyFloats.map((v: number) => v + 1).length);
if (sink === 0.5) console.log(sink);
export {};
