// perry-test: run-timeout=100
// The slow loop of patterns.ts with the property under another name, and with a key that is absent.
const N = 1000;
const rows: any[] = JSON.parse(JSON.stringify(Array.from({ length: N }, (_, i) => ({ x: i, y: i + 1, name: "n" + i }))));
const labels: any[] = JSON.parse(JSON.stringify(Array.from({ length: N }, (_, i) => ({ x: i, y: i + 1, label: "n" + i }))));
function nameTest(rows: any[]): number { let t = 0; for (const r of rows) { const { x, name } = r; if (name === "n7") t += x; } return t; }
function labelTest(rows: any[]): number { let t = 0; for (const r of rows) { const { x, label } = r; if (label === "n7") t += x; } return t; }
function onlyName(rows: any[]): number { let t = 0; for (const r of rows) { const { name } = r; if (name === "n7") t += 1; } return t; }
function onlyLabel(rows: any[]): number { let t = 0; for (const r of rows) { const { label } = r; if (label === "n7") t += 1; } return t; }
function nameNoPattern(rows: any[]): number { let t = 0; for (const r of rows) { const x = r.x, name = r.name; if (name === "n7") t += x; } return t; }
function labelNoPattern(rows: any[]): number { let t = 0; for (const r of rows) { const x = r.x, label = r.label; if (label === "n7") t += x; } return t; }
function absentTest(rows: any[]): number { let t = 0; for (const r of rows) { const { x, z } = r; if (z === "n7") t += x; } return t; }
function nameCount(rows: any[]): number { let t = 0; for (const r of rows) { const { x, name } = r; if (name) t += x; } return t; }
const cases: [string, (rows: any[]) => number, any[]][] = [["name test", nameTest, rows], ["label test", labelTest, labels], ["only name", onlyName, rows], ["only label", onlyLabel, labels], ["name no pattern", nameNoPattern, rows], ["label no pattern", labelNoPattern, labels], ["absent test", absentTest, rows], ["name truthy", nameCount, rows]];
let sink = 0;
for (const [name, f, data] of cases) {
  for (let i = 0; i < 300; i++) sink += f(data);
  let best = 1e9;
  for (let r = 0; r < 12; r++) {
    const t = performance.now();
    for (let i = 0; i < 200; i++) sink += f(data);
    best = Math.min(best, ((performance.now() - t) / 200) * 1e6 / N);
  }
  console.log(name.padEnd(18) + best.toFixed(2));
}
console.log("sink " + (sink === 0.5));
