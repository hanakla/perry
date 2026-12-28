// perry-test: run-timeout=100
// 100,000 live objects, each with keys of its own, spread three times.
const COUNT = 100000;
const all: any[] = [];
for (let i = 0; i < COUNT; i++) all.push({ ["user" + i]: i, ["name" + i]: "n" });
let sum = 0;
const start = performance.now();
for (let round = 0; round < 3; round++) for (let i = 0; i < COUNT; i++) { const c: any = { ...all[i], k: i }; sum += c.k; }
const ns = (performance.now() - start) * 1e6 / (3 * COUNT);
if (!sum) console.log("wrong");
console.log(`kept: one spread  ${ns.toFixed(2)} ns`);
console.log(`kept: MB resident  ${(process.memoryUsage().rss / 1048576).toFixed(2)} ns`);
