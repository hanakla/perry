// The control: the same program with ordinary stores.
// Every frame of `descend` holds an old array of Items. While the frames
// return, buffers are allocated, a full collection marks in steps, and each
// frame moves its Items into fresh objects and overwrites its array.
class Item {
  a: number;
  b: number;
  constructor(id: number) { this.a = id; this.b = id * 3 + 1; }
}
class Cell { held: any = null; }
class Link { next: Link | null = null; }
function buildChain(n: number): Link {
  let first = new Link();
  for (let i = 0; i < n; i++) { const link = new Link(); link.next = first; first = link; }
  return first;
}
const DEPTH = 60;
const TRIALS = 4;
const roots: any[] = [buildChain(800000)];
let sum = 0;
function burst(n: number): void {
  for (let i = 0; i < n; i++) { const bytes = new Uint8Array(20000); bytes[i] = 1; sum += bytes[i]; }
}
let survivors: Item[] = [];
function churn(): void {
  survivors = [];
  for (let i = 0; i < 1600000; i++) { const x = new Item(-1 - i); if (i % 8 === 0) survivors.push(x); }
}
const cells: Cell[] = [];
function put(slots: any, i: number, id: number): void { slots[i] = new Item(id); }
function take(slots: any, i: number): void { const c = new Cell(); c.held = slots[i]; cells.push(c); }
function descend(depth: number): void {
  const slots: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 100; i++) put(slots, i, depth * 100 + i);
  if (depth + 1 < DEPTH) descend(depth + 1);
  else churn();
  burst(100);
  for (let i = 0; i < 100; i++) take(slots, i);
  for (let i = 0; i < slots.length; i++) slots[i] = 0 * i;
  sum += slots[1];
}
let moved = 0;
let lost = 0;
for (let trial = 0; trial < TRIALS; trial++) {
  cells.length = 0;
  descend(0);
  churn();
  for (let k = 0; k < cells.length; k++) {
    const id = (DEPTH - 1 - Math.floor(k / 100)) * 100 + (k % 100);
    const x = cells[k].held;
    moved++;
    if (x === null || x.a !== id || x.b !== id * 3 + 1) lost++;
  }
}
console.log("moved", moved, "lost", lost, survivors.length, sum, roots.length);
export {};
