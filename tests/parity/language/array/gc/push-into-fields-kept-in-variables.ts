// None of these objects leaves its function, so the compiler may keep their
// fields in variables. A growing array moves whenever something was allocated
// behind it, here the other field's array: the field has to follow it.
class Pair {
  low: number[] = [];
  high: number[] = [];
  constructor() {
    for (let i = 0; i < 128; i++) {
      this.low.push(i);
      this.high.push(i + 1000);
    }
  }
}
function pair(): string {
  const p = new Pair();
  return [p.low.length, p.low[0], p.low[127], p.high.length, p.high[0], p.high[127]].join(" ");
}
console.log(pair());

class Names {
  first: string[] = [];
  second: string[] = [];
  constructor() {
    for (let i = 0; i < 40; i++) {
      this.first.push("a" + i);
      this.second.push("b" + i);
    }
  }
}
function names(): string {
  const n = new Names();
  return [n.first.length, n.first[0], n.first[39], n.second.length, n.second[39]].join(" ");
}
console.log(names());

class One {
  items: number[] = [];
  constructor() {
    for (let i = 0; i < 128; i++) this.items.push(i * 3);
  }
}
const one = new One();
console.log(one.items.length, one.items[0], one.items[127]);

// The push is outside the constructor.
class Empty {
  left: number[] = [];
  right: number[] = [];
}
function outside(): string {
  const e = new Empty();
  for (let i = 0; i < 100; i++) {
    e.left.push(i);
    e.right.push(-i);
  }
  return [e.left.length, e.left[99], e.right.length, e.right[99]].join(" ");
}
console.log(outside());

// The array is reached through another object.
class Holder {
  inner = { items: [] as number[] };
  other: number[] = [];
  constructor() {
    for (let i = 0; i < 60; i++) {
      this.inner.items.push(i);
      this.other.push(i * 2);
    }
  }
}
function through(): string {
  const h = new Holder();
  return [h.inner.items.length, h.inner.items[59], h.other.length, h.other[59]].join(" ");
}
console.log(through());

// The argument replaces the array: the field keeps the new one.
class Replaced {
  items: number[] = [1, 2, 3, 4];
  constructor() {
    this.items.push((this.items = [7, 8]).length);
  }
}
function replaced(): string {
  const r = new Replaced();
  return r.items.join(",");
}
console.log(replaced());
