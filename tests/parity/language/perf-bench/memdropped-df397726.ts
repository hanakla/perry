// perry-test: run-timeout=100
// 100,000 objects with keys of their own, one after the other, each spread three times and dropped.
const COUNT = 100000;
const last = { page: 1, size: 2 };
let sum = 0;
const start = performance.now();
for (let i = 0; i < COUNT; i++) {
  const o: any = { ["user" + i]: i, ["name" + i]: "n" };
  for (let round = 0; round < 3; round++) { const c: any = { ...o, k: i }, d: any = { ...o, ...last }; sum += c.k + d.page; }
}
const ns = (performance.now() - start) * 1e6 / (3 * COUNT);
if (!sum) console.log("wrong");
console.log(`dropped: two spreads  ${ns.toFixed(2)} ns`);
console.log(`dropped: MB resident  ${(process.memoryUsage().rss / 1048576).toFixed(2)} ns`);
