// Map.prototype.forEach and Set.prototype.forEach enter a plain compiled
// callback directly. The first rows check its arguments and its receiver. The
// rest are callees whose call does more than enter a body, which must take the
// general call: a rest parameter, a bound function, a method that reads `this`,
// a Proxy and a class.
const map = new Map<number, string>([[1, "a"], [2, "b"]]);
const set = new Set<number>([1, 2]);
const calls: unknown[] = [];

map.forEach(function (this: any, v, k, self) {
  calls.push(`${v}${k}${self === map}${this.tag}`);
}, { tag: "t" });
set.forEach(function (this: any, a, b, self) {
  calls.push(`${a}${b}${self === set}${this === undefined}`);
});
console.log(calls.splice(0).join());

map.forEach((...args) => { calls.push(args.length); });
set.forEach((...args) => { calls.push(args.length); });
map.forEach(((tag: string, v: string) => { calls.push(tag + v); }).bind(null, "bound") as any);
const holder = { tag: "h", method(this: any, v: unknown) { calls.push(`${v}${this?.tag}`); } };
map.forEach(holder.method);
map.forEach(holder.method, { tag: "given" });
map.forEach(new Proxy((v: unknown) => calls.push(`proxy${v}`), {}) as any);
console.log(calls.join());

class NotCallable {}
try {
  map.forEach(NotCallable as any);
} catch (e) {
  console.log(e instanceof TypeError);
}

// An empty collection still checks its callback.
new Map().forEach(() => { console.log("never"); });
for (const empty of [new Map(), new Set()]) {
  try {
    empty.forEach(undefined as any);
  } catch (e) {
    console.log(e instanceof TypeError);
  }
}
