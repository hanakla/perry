// parity-env: PERRY_GC_MOVING_LOOP_POLLS=1 PERRY_GC_SCHEDULE_SEED=11816 PERRY_GC_SCHEDULE_RATE=1 PERRY_GC_SCHEDULE_ALLOC_KB=0 PERRY_GC_PROTECT_FROMSPACE=1 PERRY_GC_VERIFY_EVACUATION=1
// A for-of over a Map or a Set reads the entry in the loop's test and hands it
// to the bindings of the body. A binding that a closure writes lives in a box,
// whose allocation may move the entry's value before the next binding takes it;
// so may any statement of the body before the next step.
type Cell = { n: number };
function fill(size: number): Map<string, Cell> {
  const m = new Map<string, Cell>();
  for (let i = 0; i < size; i++) m.set(`key${i}`, { n: i });
  return m;
}
function boxed(m: Map<string, Cell>): string {
  const read: (() => string)[] = [];
  for (let [k, v] of m) {
    read.push(() => {
      k += "!";
      v = { n: v.n + 1 };
      return k + v.n;
    });
  }
  return read.map((f) => f() + f()).join();
}
function allocating(m: Map<string, Cell>): number {
  let intact = 0;
  for (const [k, v] of m) {
    const garbage: string[] = [];
    for (let i = 0; i < 5; i++) garbage.push(`${k}-${i}`);
    if (garbage[4] === `${k}-4` && k === `key${v.n}`) intact++;
  }
  return intact;
}
function elements(s: Set<Cell>): string {
  const read: (() => number)[] = [];
  for (let v of s) {
    read.push(() => {
      v = { n: v.n * 2 };
      return v.n;
    });
  }
  return read.map((f) => f() + f()).join();
}
console.log(boxed(fill(12)));
console.log(allocating(fill(40)));
console.log(elements(new Set(fill(12).values())));

// In the module's own code a binding's box is allocated at the binding.
const cells: Map<string, Cell> = fill(12);
const late: (() => string)[] = [];
for (let [k, v] of cells) {
  late.push(() => {
    k += "!";
    v = { n: v.n + 1 };
    return k + v.n;
  });
}
console.log(late.map((f) => f() + f()).join());
const cellSet: Set<Cell> = new Set(fill(12).values());
const lateElements: (() => number)[] = [];
for (let v of cellSet) {
  lateElements.push(() => {
    v = { n: v.n * 2 };
    return v.n;
  });
}
console.log(lateElements.map((f) => f() + f()).join());
