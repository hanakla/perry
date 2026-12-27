// `pop` on a value declared as an array that is an ordinary object with index
// keys. It has no `pop`, wherever the variable lives, and no key is removed.
function build(n: number): any {
  const o: any = {};
  for (let i = 0; i < n; i++) o[i] = i;
  return o;
}
function attempt(name: string, o: any, pop: () => unknown): void {
  let result = "no throw";
  try {
    pop();
  } catch (e) {
    result = (e as Error).constructor.name;
  }
  console.log(name, result, JSON.stringify(o));
}

let moduleValue: number[] = [];
class Holder {
  items: number[] = [];
  take(): number | undefined {
    return this.items.pop();
  }
}
function onParameter(a: number[]): void {
  let result = "no throw";
  try {
    a.pop();
  } catch (e) {
    result = (e as Error).constructor.name;
  }
  console.log("parameter", result, JSON.stringify(a));
}
function onCaptured(n: number): void {
  const a: number[] = build(n);
  const take = (): number | undefined => a.pop();
  attempt("captured", a, take);
}
for (const n of [3, 5, 40]) {
  onParameter(build(n));
  onCaptured(n);
  moduleValue = build(n);
  attempt("module", moduleValue, () => moduleValue.pop());
  const holder = new Holder();
  holder.items = build(n);
  attempt("field", holder.items, () => holder.take());
}

// The object borrows the method: the generic algorithm, by `length`.
const borrowed: any = build(3);
borrowed.length = 3;
borrowed.pop = Array.prototype.pop;
moduleValue = borrowed;
console.log("borrowed", moduleValue.pop(), JSON.stringify(borrowed));

// An Array subclass keeps its elements in the same place, and does have `pop`.
class Stack extends Array<number> {}
function onSubclass(a: number[]): void {
  for (let i = 0; i < 40; i++) a.push(i);
  let sum = 0;
  for (let i = 0; i < 30; i++) sum += a.pop() ?? 0;
  console.log("subclass", sum, a.length, a[9], a[10], a instanceof Stack);
}
onSubclass(new Stack());
