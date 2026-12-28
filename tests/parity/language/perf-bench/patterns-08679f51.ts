// perry-test: run-timeout=100
// Object patterns in places other than a loop that sums.
const N = 1000;
const rows: any[] = JSON.parse(JSON.stringify(Array.from({ length: N }, (_, i) => ({ x: i, y: i + 1, name: "n" + i }))));
function parameter({ x, y }: any): number { return x - y; }
function parameters(rows: any[]): number { let t = 0; for (const r of rows) t += parameter(r); return t; }
function branch(rows: any[]): number { let t = 0; for (const r of rows) { const { x, name } = r; if (name === "n7") t += x; } return t; }
function defaults(rows: any[]): number { let t = 0; for (const r of rows) { const { x, z = 1 } = r; t += x * z; } return t; }
function assign(rows: any[]): number { let x = 0, y = 0, t = 0; for (const r of rows) { ({ x, y } = r); t += x * y; } return t; }
function sum(rows: any[]): number { let t = 0; for (const { x, y } of rows) t += x + y; return t; }
function callback(rows: any[]): number { return rows.map(({ x }) => x).length; }
const cases: [string, (rows: any[]) => number][] = [["parameter", parameters], ["branch", branch], ["default", defaults], ["assignment", assign], ["for-of sum", sum], ["map callback", callback]];
let sink = 0;
for (const [name, f] of cases) {
  for (let i = 0; i < 300; i++) sink += f(rows);
  let best = 1e9;
  for (let r = 0; r < 12; r++) {
    const t = performance.now();
    for (let i = 0; i < 200; i++) sink += f(rows);
    best = Math.min(best, ((performance.now() - t) / 200) * 1e6 / N);
  }
  console.log(name.padEnd(14) + best.toFixed(2));
}
console.log("sink " + (sink === 0.5));
