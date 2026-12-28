// perry-test: run-timeout=100
// Objects of ONE layout, made, spread and dropped: 100,000, and then to one and five million.
const last = { page: 1, size: 2 };
let sum = 0;
const run = (from: number, to: number): void => {
  for (let i = from; i < to; i++) {
    const o: any = { user: i, name: "n", tags: [i] };
    const c: any = { ...o, k: i }, d: any = { ...o, ...last }, e: any = { z: 1, ...o };
    sum += c.k + d.page + e.user;
  }
};
const mb = (label: string): void => console.log(`${label}  ${(process.memoryUsage().rss / 1048576).toFixed(2)} ns`);
const start = performance.now(); run(0, 100000); const ns = (performance.now() - start) * 1e6 / 100000;
console.log(`one layout: three spreads  ${ns.toFixed(2)} ns`);
mb("one layout: MB after 100,000"); run(100000, 1000000); mb("one layout: MB after 1,000,000"); run(1000000, 5000000); mb("one layout: MB after 5,000,000");
if (!sum) console.log("wrong");
