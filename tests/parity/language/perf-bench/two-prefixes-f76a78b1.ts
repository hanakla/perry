// perry-test: run-timeout=100
// Copies of keys added one by one, after two keys of the literal, for eight pairs of names.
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
for (const n of [1, 12, 14]) {
  const o: any = {};
  for (let i = 0; i < n; i++) o["k" + i] = i;
  time(`{c, d, ...${n} keys}`, N, () => ({ c: 1, d: 2, ...o }));
  time(`{a, b, ...${n} keys}`, N, () => ({ a: 1, b: 2, ...o }));
  time(`{e, f, ...${n} keys}`, N, () => ({ e: 1, f: 2, ...o }));
  time(`{g, h, ...${n} keys}`, N, () => ({ g: 1, h: 2, ...o }));
  time(`{i, j, ...${n} keys}`, N, () => ({ i: 1, j: 2, ...o }));
  time(`{l, m, ...${n} keys}`, N, () => ({ l: 1, m: 2, ...o }));
  time(`{p, q, ...${n} keys}`, N, () => ({ p: 1, q: 2, ...o }));
  time(`{r, s, ...${n} keys}`, N, () => ({ r: 1, s: 2, ...o }));
}
if (sink === 1) console.log("sink");
