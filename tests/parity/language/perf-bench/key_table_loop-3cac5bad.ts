// perry-test: run-timeout=100
class Rec { a: any = 0; v: any = 0; w: any = 0; }
const recs: any[] = [], bags: any[] = [], mixed: any[] = [], few: any[] = [];
for (let i = 0; i < 1000; i++) {
  recs.push(new Rec());
  const b: any = {};
  for (let j = 0; j < 12; j++) b["p" + j] = 0;
  bags.push(b);
  mixed.push(i % 2 === 0 ? new Rec() : { v: 0, a: 0 });
}
for (let i = 0; i < 4; i++) few.push(new Rec());

function table1000(boxes: any): void {
  const K: any = ["a", "v"];
  for (let r = 0; r < 40; r++) {
    for (let j = 0; j < 1000; j++) { const o = boxes[j]; o[K[r % 2]] = r + j; }
  }
}
function table100(boxes: any): void {
  const K: any = ["a", "v"];
  for (let r = 0; r < 40; r++) {
    for (let j = 0; j < 100; j++) { const o = boxes[j]; o[K[r % 2]] = r + j; }
  }
}
function table4(boxes: any): void {
  const K: any = ["a", "v"];
  for (let r = 0; r < 2; r++) {
    for (let j = 0; j < 4; j++) { const o = boxes[j]; o[K[r % 2]] = r + j; }
  }
}
function tableAdded(boxes: any): void {
  const K: any = ["p1", "p11"];
  for (let r = 0; r < 40; r++) {
    for (let j = 0; j < 1000; j++) { const o = boxes[j]; o[K[r % 2]] = r + j; }
  }
}
function fixedKey(boxes: any): void {
  for (let r = 0; r < 40; r++) {
    for (let j = 0; j < 1000; j++) { const o = boxes[j]; o.a = r + j; }
  }
}
let kept: any[] = [];
function newObjects(): void {
  const boxes: any[] = [];
  for (let i = 0; i < 1000; i++) boxes.push(new Rec());
  table1000(boxes);
  kept = boxes;
}
const cases: [string, number, number, () => void][] = [
  ["key table, 1000 objects, 40 rounds", 40000, 40, () => table1000(recs)],
  ["key table, 100 objects, 40 rounds", 4000, 400, () => table100(recs)],
  ["key table, 4 objects, 2 rounds", 8, 40000, () => table4(few)],
  ["key table, keys added later", 40000, 40, () => tableAdded(bags)],
  ["key table, objects of two shapes", 40000, 10, () => table1000(mixed)],
  ["key table, new objects each time", 40000, 40, newObjects],
  ["fixed key, 1000 objects, 40 rounds", 40000, 40, () => fixedKey(recs)],
];
for (const [name, stores, calls, f] of cases) {
  for (let i = 0; i < calls; i++) f();
  let best = 1e9;
  for (let s = 0; s < 25; s++) {
    const t = performance.now();
    for (let i = 0; i < calls; i++) f();
    best = Math.min(best, ((performance.now() - t) * 1e6) / (calls * stores));
  }
  console.log(name + "\t" + best.toFixed(3));
}
if (recs[1].a + few[1].v + bags[1].p1 + mixed[1].v + kept[1].a === 0.5) console.log("unreachable");
