// perry-test: run-timeout=100
// Objects that each have a layout of their OWN, made, spread and dropped, for longer and longer.
const last = { page: 1, size: 2 };
let sum = 0;
const run = (from: number, to: number): void => {
  for (let i = from; i < to; i++) {
    const o: any = { ["user" + i]: i, ["name" + i]: "n" };
    const c: any = { ...o, k: i }, d: any = { ...o, ...last }, e: any = { ...o, ...last };
    sum += c.k + d.page + e.size;
  }
};
const mb = (label: string): void => console.log(`${label}  ${(process.memoryUsage().rss / 1048576).toFixed(2)} ns`);
run(0, 100000); mb("own layouts: MB after 100,000"); run(100000, 200000); mb("own layouts: MB after 200,000");
run(200000, 400000); mb("own layouts: MB after 400,000"); run(400000, 800000); mb("own layouts: MB after 800,000");
// Ordinary work afterwards, in which the collector runs: what comes back.
let keep: any[] = [];
for (let round = 0; round < 60; round++) { keep = []; for (let i = 0; i < 50000; i++) keep.push({ id: i, text: "t" + i, list: [i, round] }); sum += keep.length; }
mb("own layouts: MB after other work");
if (!sum) console.log("wrong");
