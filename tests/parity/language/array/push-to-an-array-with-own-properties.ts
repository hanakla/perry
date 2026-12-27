// An array that owns a property or has another prototype is pushed to by
// name. It grows like any other, and its field stays on it.
function fill(items: any, other: number[]): { items: any; other: number[] } {
  const o = { items, other };
  for (let i = 0; i < 128; i++) {
    o.items.push(i);
    o.other.push(i);
  }
  return o;
}
function show(name: string, o: { items: any; other: number[] }): void {
  let sum = 0;
  for (let i = 0; i < o.items.length; i++) sum += o.items[i];
  console.log(name, o.items.length, sum, o.items.tag, o.other.length);
}

show("tagged", fill(Object.assign([], { tag: "t" }), []));
show("prototype", fill(Object.setPrototypeOf([], { __proto__: Array.prototype, tag: "p" }), []));

// The property appears between two pushes, on a field kept in a variable.
class Named {
  items: any = [];
  other: number[] = [];
  constructor() {
    for (let i = 0; i < 128; i++) {
      if (i === 10) this.items.tag = "n";
      this.items.push(i);
      this.other.push(i);
    }
  }
}
function named(): string {
  const n = new Named();
  return [n.items.length, n.items[0], n.items[127], n.items.tag, n.other[127]].join(" ");
}
console.log("named", named());

// A method of the array's own: its result is the value of the call.
const own: { items: any } = { items: [] };
own.items.push = function (v: number) {
  for (let i = 0; i < 40; i++) this[this.length] = v;
  return { pushed: v };
};
let last: any;
for (let i = 0; i < 20; i++) last = own.items.push(i);
console.log("own", last.pushed, own.items.length, own.items[0], own.items[799]);

// It replaces the field: the new array stays.
const replaced: { items: any } = { items: [1] };
replaced.items.push = function (v: number) {
  replaced.items = [v];
  this[this.length] = v;
  return 0;
};
replaced.items.push(5);
console.log("replaced", replaced.items.join());
