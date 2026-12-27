// GetIterator reads `@@iterator` once, on the receiver first and then on its
// prototype chain, and calls it with the receiver.
const log: string[] = [];
const flush = (label: string, ...values: unknown[]): void => {
  console.log(label, ...values, log.length ? `[${log.splice(0).join(" ")}]` : "");
};
const attempt = (label: string, source: any): void => {
  let a: any, b: any;
  try { [a, b] = source; flush(label, a, b); } catch (e) { flush(label, (e as Error).name); }
};
function* two(this: any) { log.push(this?.name ?? typeof this); yield 1; yield 2; }

attempt("own", { name: "own", [Symbol.iterator]: two });
const getter: any = { name: "getter", get [Symbol.iterator]() { log.push(`get ${this.name}`); return two; } };
attempt("own getter", getter);
attempt("inherited getter", Object.create(getter, { name: { value: "heir" } }));
attempt("getter without a method", { get [Symbol.iterator]() { log.push("get"); return undefined; } });
attempt("own null hides the chain", Object.create(getter, { [Symbol.iterator]: { value: null } }));
attempt("own undefined", { [Symbol.iterator]: undefined });
attempt("not callable", { [Symbol.iterator]: 1 });
attempt("not an object", { [Symbol.iterator]: () => 1 });
const setterOnly: any = { set [Symbol.iterator](_: any) {} };
attempt("setter only", setterOnly);
const removed: any = { name: "removed", [Symbol.iterator]: two };
delete removed[Symbol.iterator];
attempt("deleted", removed);
removed[Symbol.iterator] = two;
attempt("put back", removed);
const many: any = { name: "many" };
for (let i = 0; i < 60; i++) many[`key${i}`] = i;
many[Symbol("other")] = 0;
many[Symbol.iterator] = two;
attempt("many keys", many);
attempt("frozen", Object.freeze({ name: "frozen", [Symbol.iterator]: two }));

class Base { name = "instance"; *[Symbol.iterator](): any { log.push(this.name); yield "base"; yield "class"; } }
class Derived extends Base { name = "derived"; }
attempt("class", new Base());
attempt("derived", new Derived());
const overridden: any = new Derived();
overridden[Symbol.iterator] = two;
attempt("own over class", overridden);
attempt("static", class { static *[Symbol.iterator]() { yield "static"; } });
for (const [label, value] of [
  ["array", [7, 8]], ["map", new Map([[1, 2]])], ["set", new Set([3, 4])],
  ["array subclass", new (class extends Array {})(5, 6)], ["set subclass", new (class extends Set {})([5, 6])],
] as [string, any][]) {
  attempt(label, value);
  value.name = label;
  value[Symbol.iterator] = two;
  attempt(`${label} with own`, value);
}
function args(..._: any[]): any { return arguments; }
attempt("arguments", args(1, 2));
const replaced = args(1, 2);
replaced.name = "arguments";
replaced[Symbol.iterator] = two;
attempt("arguments with own", replaced);
attempt("params", new URLSearchParams("a=1&b=2"));
attempt("built-in iterator", new Set([1, 2]).values());
attempt("plain object", { name: "none" });
attempt("proxy", new Proxy({ name: "target", [Symbol.iterator]: two }, { get(t: any, key) { log.push(`trap ${String(key)}`); return t[key]; } }));
