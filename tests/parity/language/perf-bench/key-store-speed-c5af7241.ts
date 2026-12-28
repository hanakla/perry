// perry-test: run-timeout=100
// ns for one store by a constant key. "early" is a key that a function declaration of the same function reads.
const N = 4_000_000;
class Item { size = 0; name = "a"; }
class Counter {
  size = 0;
  fill(n: number): number {
    const KEY = "size";
    for (let i = 0; i < n; i++) this[KEY] = i;
    return this.size + label().length;
    function label(): string { return KEY; }
  }
}
function declared(item: Item): number {
  const KEY = "size";
  for (let i = 0; i < N; i++) item[KEY] = i;
  return item.size;
}
function early(item: Item): number {
  const KEY = "size";
  for (let i = 0; i < N; i++) item[KEY] = i;
  return item.size + label().length;
  function label(): string { return KEY; }
}
function earlyObject(item: any): number {
  const KEY = "size";
  for (let i = 0; i < N; i++) item[KEY] = i;
  return item.size + label().length;
  function label(): string { return KEY; }
}
function earlyString(item: any): number {
  const KEY = "name";
  for (let i = 0; i < N; i++) item[KEY] = i & 1 ? "odd" : "even";
  return item.name.length + label().length;
  function label(): string { return KEY; }
}
// A number that is no known integer range.
function earlyFloat(item: Item): number {
  const KEY = "size";
  for (let i = 0; i < N; i++) item[KEY] = i * 0.5;
  return item.size + label().length;
  function label(): string { return KEY; }
}
class Total { sum = 0; get size(): number { return this.sum; } set size(v: number) { this.sum = v; } }
function earlySetter(item: Total): number {
  const KEY = "size";
  for (let i = 0; i < N; i++) item[KEY] += 1;
  return item.sum + label().length;
  function label(): string { return KEY; }
}
// The value is a variable that a closure writes.
function earlyBoxed(item: Item): number {
  const KEY = "size";
  let value = 1;
  const step = (): void => { value += 1; };
  step();
  for (let i = 0; i < N; i++) item[KEY] = value;
  step();
  return item.size + value + label().length;
  function label(): string { return KEY; }
}
function inCase(op: number, item: Item): number {
  switch (op) {
    case 0: const KEY = "size";
    case 1: for (let i = 0; i < N; i++) item[KEY] = i;
  }
  return item.size;
}
const forms: [string, () => number][] = [
  ["declared", () => declared(new Item())], ["early_class", () => early(new Item())], ["early_this", () => new Counter().fill(N)],
  ["early_object", () => earlyObject({ size: 0 })], ["early_string", () => earlyString({ name: "a" })], ["early_float", () => earlyFloat(new Item())], ["early_setter", () => earlySetter(new Total())], ["early_boxed", () => earlyBoxed(new Item())], ["case_class", () => inCase(0, new Item())],
];
let sink = 0;
for (const [name, run] of forms) {
  let best = Infinity;
  for (let r = 0; r < 5; r++) {
    const t = performance.now();
    sink += run();
    best = Math.min(best, ((performance.now() - t) * 1e6) / N);
  }
  console.log(name, best.toFixed(3));
}
if (sink === -1) console.log("sink", 0);
export {};
