// perry-test: run-timeout=100
// The same spread behind different keys: a cost that only some keys have is one of the key-add cache.
let sink = 0;
function time(name: string, n: number, f: () => any) {
  for (let i = 0; i < n; i++) { const r = f(); if (r) sink++; }
  let best = Infinity;
  for (let rep = 0; rep < 5; rep++) {
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < n; i++) { const r = f(); if (r) sink++; }
    const ns = Number(process.hrtime.bigint() - t0) / n;
    if (ns < best) best = ns;
  }
  console.log(`${name}  ${best.toFixed(1)} ns`);
}
const N = 4000;
const o: any = {};
for (let i = 0; i < 12; i++) o["k" + i] = i;
time("{a, b, ...12 keys}", N, () => ({ a: 1, b: 2, ...o }));
time("{c, d, ...12 keys}", N, () => ({ c: 1, d: 2, ...o }));
time("{e, f, ...12 keys}", N, () => ({ e: 1, f: 2, ...o }));
time("{g, h, ...12 keys}", N, () => ({ g: 1, h: 2, ...o }));
time("{m, n, ...12 keys}", N, () => ({ m: 1, n: 2, ...o }));
time("{p, q, ...12 keys}", N, () => ({ p: 1, q: 2, ...o }));
time("{r, s, ...12 keys}", N, () => ({ r: 1, s: 2, ...o }));
time("{u, v, ...12 keys}", N, () => ({ u: 1, v: 2, ...o }));
time("{w, x, ...12 keys}", N, () => ({ w: 1, x: 2, ...o }));
time("{name, size, ...12 keys}", N, () => ({ name: 1, size: 2, ...o }));
time("{width, height, ...12 keys}", N, () => ({ width: 1, height: 2, ...o }));
time("{debug, level, ...12 keys}", N, () => ({ debug: 1, level: 2, ...o }));
if (sink === 0) console.log("sink");
