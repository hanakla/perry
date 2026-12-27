// A loop over a Map or a Set without a declared type: every way out of it, and
// the sources that must be iterated through their own iterator.
const log = (name: string, ...values: any[]) => console.log(name, JSON.stringify(values));

const numbers = (count: number): any => {
  const map: any = new Map();
  for (let i = 0; i < count; i++) map.set(i, i * 10);
  return map;
};

function firstOver(source: any, limit: number): any {
  for (const item of source) {
    const value = Array.isArray(item) ? item[1] : item;
    if (value > limit) return item;
  }
  return "none";
}

function throwAt(source: any, limit: number): any {
  const seen: any[] = [];
  try {
    for (const [key, value] of source) {
      seen.push(key);
      if (value >= limit) throw new Error(`at ${key}`);
    }
  } catch (error: any) {
    seen.push(error.message);
  } finally {
    seen.push("finally");
  }
  return seen;
}

const map = numbers(6);
const set: any = new Set([5, 15, 25, 35]);
log("return", firstOver(map, 20), firstOver(set, 20), firstOver(map, 99), firstOver(set, 99));
log("throw", throwAt(map, 30), throwAt(map, 99), throwAt(new Map(), 0));

// One loop, entered with sources of every kind in turn.
function* generate() {
  yield 1;
  yield 30;
}
const own = {
  *[Symbol.iterator]() {
    try {
      yield 7;
      yield 70;
      yield 700;
    } finally {
      console.log("own closed");
    }
  },
};
for (const source of [map, [1, 2, 300], set, generate(), own, "ab", map.keys(), new Map(), map, [], own]) {
  log("mixed", firstOver(source, 20));
}

// Nested loops over one collection, with labels.
const pairs: any[] = [];
outer: for (const a of set) {
  for (const b of set) {
    if (b > a) continue outer;
    if (a > 25) break outer;
    pairs.push([a, b]);
  }
}
log("nested", pairs);

// An iterator that a loop leaves early goes on where the loop stopped.
const keys = map.keys();
for (const key of keys) if (key === 2) break;
log("resumed", keys.next(), [...keys]);

// Changes between two steps.
function drain(source: any, visit: (item: any) => void) {
  const items: any[] = [];
  for (const item of source) {
    items.push(item);
    visit(item);
  }
  return items;
}
const many: any = new Set(numbers(300).keys());
const kept = drain(many, (item) => {
  for (let i = item - 9; i < item; i++) many.delete(i);
  if (item % 4 === 1) many.delete(item + 1);
});
log("deletes", kept.length, kept.slice(-4), many.size);
const cleared = numbers(3);
log("cleared", drain(cleared, ([key]) => {
  if (key === 1) cleared.clear(), cleared.set(8, 80).set(9, 90);
}));
const appended: any = new Set([1]);
log("appended", drain(appended, (item) => item < 5 && appended.add(item + 1)));

// Subclasses, with and without an iterator of their own.
class Plain extends Map<any, any> {}
class Doubled extends Set<any> {
  *[Symbol.iterator](): any {
    for (const item of [...super.values()]) yield item * 2;
  }
}
const plain: any = new Plain([[1, 10], [2, 30]]);
log("subclass", firstOver(plain, 20), drain(plain, () => {}), drain(new Doubled([1, 2]), () => {}));

// An own Symbol.iterator, assigned or defined.
const assigned = numbers(2);
assigned[Symbol.iterator] = () => [["assigned", 1]].values();
const defined: any = new Set([1]);
Object.defineProperty(defined, Symbol.iterator, { value: () => ["defined"].values() });
log("own", drain(assigned, () => {}), drain(defined, () => {}), drain(numbers(1), () => {}));

// `return` and `next` of the collection itself are not the iterator's.
const members = numbers(3);
members.return = () => console.log("never called");
members.next = 5;
for (const entry of members) {
  log("members", entry);
  break;
}

// A collection that is itself an iterator, and iterators without a callable `next`.
const counting: any = new Map([["x", 1]]);
let count = 0;
counting.next = () => ({ value: ++count, done: count > 3 });
log("is iterator", drain({ [Symbol.iterator]: () => counting }, () => {}));
for (const next of [5, 0, undefined, "next"]) {
  const iterator: any = new Map([["x", 1]]);
  iterator.next = next;
  try {
    for (const item of { [Symbol.iterator]: () => iterator } as any) log("wrong", item);
  } catch (error) {
    log("next", String(next), error instanceof TypeError);
  }
}

// Proxies.
const reads: string[] = [];
const forwarding: any = new Proxy(numbers(2), {
  get(target: any, key) {
    reads.push(String(key));
    const value = target[key];
    return typeof value === "function" ? value.bind(target) : value;
  },
});
log("proxy", drain(forwarding, () => {}), reads);
try {
  for (const item of new Proxy(numbers(1), {}) as any) log("wrong", item);
} catch (error) {
  log("bare proxy", error instanceof TypeError);
}

// Loops in a generator and in an async function, suspended between steps.
function* entriesOf(source: any): any {
  for (const [key, value] of source) yield key + value;
}
log("generator", [...entriesOf(map)], entriesOf(set.entries()).next());
async function total(source: any) {
  let sum = 0;
  for (const item of source) sum += await item;
  return sum;
}
total(set).then((sum) => log("async", sum));

// The entry array and its contents survive the work of the body.
const objects: any = new Map();
for (let i = 0; i < 3000; i++) objects.set({ id: i }, [`value ${i}`]);
let sum = 0;
for (const entry of objects) {
  const copies = [];
  for (let i = 0; i < 4; i++) copies.push({ id: entry[0].id });
  sum += copies[3].id + entry[1][0].length;
}
log("objects", sum);
