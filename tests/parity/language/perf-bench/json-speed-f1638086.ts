// perry-test: run-timeout=100
let sink = 0;
const rows = Array.from({ length: 200 }, (_, i) => ({ id: i, name: "n" + i, ok: true }));
const nested = Array.from({ length: 200 }, (_, i) => ({ id: i, tags: ["a", "b"], owner: { id: i, name: "o" } }));
const mixed = Array.from({ length: 200 }, (_, i) => ({ id: i, parent: i % 2 ? { id: i } : null }));
const records = Array.from({ length: 200 }, (_, i) => ({ id: i, name: "n" + i, tags: ["a", "b"], meta: { page: i, next: null } }));
const deep = { list: nested, total: 200, meta: { page: 1, next: null } };
const forms: [string, () => string][] = [
  ["JSON.stringify(rows)", () => JSON.stringify(rows)], ["JSON.stringify(rows with objects)", () => JSON.stringify(nested)], ["JSON.stringify(rows, null or object)", () => JSON.stringify(mixed)], ["JSON.stringify(object with rows)", () => JSON.stringify(deep)], ["JSON.stringify(rows with objects, null, 2)", () => JSON.stringify(nested, null, 2)], ["JSON.stringify(small object)", () => JSON.stringify(deep.meta)],
];
for (const [name, f] of forms) {
  for (let r = 0; r < 200; r++) sink += f().length;
  let best = 1e9; const end = performance.now() + 350;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f().length; best = Math.min(best, (performance.now() - t) * 1e5); }
  console.log(name.padEnd(46) + best.toFixed(1) + " ns");
}
if (sink === 0.5) console.log(sink);
