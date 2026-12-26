// An array pattern over a `Set`: the elements it reads, and when it reads them.
// A computed member or `Object.defineProperty` anywhere in the program selects
// the iterator steps for every pattern, so this file has neither.
const show = (label: string, ...values: unknown[]): void => console.log(label, ...values);

function read(source: any): string {
  let a: any, b: any, c: any;
  [a, , b, c = "none"] = source;
  const [d = a, e] = source;
  return [a, b, c, d, e].map(String).join(" ");
}
const holes = new Set<any>(["w", "x", "y", "z", "v"]);
show("sets", read(new Set()), "|", read(new Set([1])), "|", read(new Set([1, 2, 3, 4, 5])));
holes.delete("w");
holes.delete("y");
show("deleted", read(holes));
holes.delete("z");
holes.delete("v");
show("deleted", read(holes));
holes.clear();
holes.add("again");
show("cleared", read(holes));
show("undefined", read(new Set([undefined, null, NaN, undefined])));
class Kept extends Set<number> {}
show("others", read(new Kept([1, 2, 3])), "|", read(new Map([[1, 2]])), "|", read("héé"));

// The array and the Set hold different kinds of values.
function either(source: Set<string> | number[]): string {
  let first: string | number, second: string | number;
  [first, second] = source;
  return typeof first + first + typeof second + second;
}
show("either", either([1.5, 2]), either(new Set(["p".repeat(20), "q"])));

// A default or a target that changes the Set is seen by the later elements.
const log: string[] = [];
function drop(set: Set<any>, gone: any, added: any): string {
  log.push(`drop ${gone}`);
  set.delete(gone);
  set.add(added);
  return "default";
}
const first = new Set<any>([undefined, 1, 2]);
const [a = drop(first, 1, 3), b, c, d] = first;
show("default", a, b, c, d);
const present = new Set<any>([0, 1]);
const [e = drop(present, 1, 9), f] = present;
show("default not used", e, f);
const last = new Set<any>([1]);
const [g, h = drop(last, 1, 2), i] = last;
show("default at the end", g, h, i);
const only = new Set<any>([1]);
const [j, k = drop(only, 1, 2)] = only;
show("last default", j, k, [...only].join());
const [m, n = m + 1] = new Set([4]);
show("last default reads a name", m, n);
const [o = drop(only, 2, 3), ,] = new Set([undefined, 5]);
show("elision after a default", o);
const stored = new Set<any>([1, 2, 3]);
const target = { set x(v: any) { log.push(`x ${v}`); stored.delete(2); stored.add(4); } };
let after: any, end: any;
[target.x, after, end] = stored;
show("setter", after, end, [...stored].join());
const [head, ...rest] = new Set([1, 2, 3]);
show("rest", head, rest);
const [[inner], other = 5] = new Set<any>([new Set(["in"])]);
show("nested", inner, other);

let left: any = 1, right: any = 2;
[left, right] = new Set([right, left]);
show("swap", left, right);
try {
  [left, late] = new Set([7, 8]);
} catch (error) {
  show("dead zone", (error as Error).name, left);
}
let late: any = 0;
const fail = (): any => { throw new Error("default"); };
try {
  [left, right = fail()] = new Set([3]);
} catch (error) {
  show("last default throws", (error as Error).message, left, right);
}
show("log", log.join(", "));
