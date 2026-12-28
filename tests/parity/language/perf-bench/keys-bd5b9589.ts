// perry-test: run-timeout=100
// Reads of a key through values of unknown type. The runtime names some of the keys too.
const N = 1000;
const make = (key: string): any[] => JSON.parse(JSON.stringify(Array.from({ length: N }, (_, i) => ({ x: i, y: i + 1, [key]: "n" + i }))));
const shaped = (rows: any[]): any[] => JSON.parse(JSON.stringify(rows));
const names = shaped(Array.from({ length: N }, (_, i) => ({ x: i, y: i + 1, name: "n" + i })));
const types = shaped(Array.from({ length: N }, (_, i) => ({ x: i, y: i + 1, type: "n" + i })));
const closeds = shaped(Array.from({ length: N }, (_, i) => ({ x: i, y: i + 1, closed: "n" + i })));
const labels = shaped(Array.from({ length: N }, (_, i) => ({ x: i, y: i + 1, label: "n" + i })));
const late = make("name").map((r, i) => ({ a: i, b: i, c: i, ...r }));
function patternName(rows: any[]): number { let t = 0; for (const r of rows) { const { x, name } = r; if (name === "n7") t += x; } return t; }
function patternType(rows: any[]): number { let t = 0; for (const r of rows) { const { x, type } = r; if (type === "n7") t += x; } return t; }
function patternClosed(rows: any[]): number { let t = 0; for (const r of rows) { const { x, closed } = r; if (closed === "n7") t += x; } return t; }
function patternLabel(rows: any[]): number { let t = 0; for (const r of rows) { const { x, label } = r; if (label === "n7") t += x; } return t; }
const readName = (o: any): any => o.name;
const readType = (o: any): any => o.type;
const readLabel = (o: any): any => o.label;
function callName(rows: any[]): number { let t = 0; for (let i = 0; i < rows.length; i++) if (readName(rows[i]) === "n7") t++; return t; }
function callType(rows: any[]): number { let t = 0; for (let i = 0; i < rows.length; i++) if (readType(rows[i]) === "n7") t++; return t; }
function callLabel(rows: any[]): number { let t = 0; for (let i = 0; i < rows.length; i++) if (readLabel(rows[i]) === "n7") t++; return t; }
const filterName = (rows: any[]): number => rows.filter((r) => r.name === "n7").length;
const filterLabel = (rows: any[]): number => rows.filter((r) => r.label === "n7").length;
function storeName(rows: any[]): number { for (const r of rows) { const o: any = r; o.name = "n1"; } return 1; }
const cases: [string, (rows: any[]) => number, any[]][] = [
  ["{ x, name }", patternName, names], ["{ x, type }", patternType, types], ["{ x, closed }", patternClosed, closeds], ["{ x, label }", patternLabel, labels],
  ["o.name in a function", callName, names], ["o.type in a function", callType, types], ["o.label in a function", callLabel, labels],
  ["filter r.name", filterName, names], ["filter r.label", filterLabel, labels],
  ["{ x, name } at another slot", patternName, late], ["store o.name", storeName, make("name")]];
let sink = 0;
for (const [name, f, data] of cases) {
  for (let i = 0; i < 300; i++) sink += f(data);
  let best = 1e9;
  for (let r = 0; r < 12; r++) {
    const t = performance.now();
    for (let i = 0; i < 200; i++) sink += f(data);
    best = Math.min(best, ((performance.now() - t) / 200) * 1e6 / N);
  }
  console.log(name.padEnd(30) + best.toFixed(2));
}
console.log("sink " + (sink === 0.5));
