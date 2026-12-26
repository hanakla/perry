// `next` is read once, when the iterator is opened, from the iterator or its
// prototype chain, and every step calls that function with the iterator.
let log: string[] = [];
const flush = (label: string, ...values: unknown[]): void => {
  console.log(label, ...values, log.length ? `[${log.join(" ")}]` : "");
  log = [];
};
const over = (iterator: any): any => ({ [Symbol.iterator]: () => iterator });
const attempt = (label: string, iterator: any): void => {
  let a: any, b: any;
  try { [a, b] = over(iterator); flush(label, a, b); } catch (e) { flush(label, (e as Error).name); }
};
function counting(this: any) { this.i = (this.i ?? 0) + 1; return { value: `${this.tag}${this.i}`, done: false }; }

attempt("own", { tag: "own", next: counting });
const getter = { tag: "getter", get next() { log.push(`get ${this.tag}`); return counting; } };
attempt("getter", getter);
attempt("inherited getter", Object.create(getter, { tag: { value: "heir" } }));
class Counter { tag = "class"; i = 0; next(...args: any[]) { log.push(`${args.length}`); return counting.call(this); } }
class Late extends Counter { tag = "late"; next() { return super.next(); } }
attempt("class", new Counter());
attempt("derived", new Late());
const shadowed: any = new Counter();
shadowed.next = () => ({ value: "shadow", done: false });
attempt("own over class", shadowed);
const swapped: any = { tag: "swapped", next() { this.next = () => ({ value: "new", done: false }); return counting.call(this); } };
attempt("replaced by a step", swapped);
attempt("null prototype", Object.assign(Object.create(null), { tag: "null", next: counting }));
const crowded: any = { tag: "crowded" };
for (let i = 0; i < 50; i++) crowded[`key${i}`] = i;
crowded.next = counting;
attempt("many keys", crowded);
const deleted: any = new Counter();
deleted.next = () => ({ value: "deleted", done: false });
delete deleted.next;
attempt("own deleted", deleted);
attempt("absent", { tag: "absent" });
attempt("not callable", { next: 1 });
const bound = { tag: "bound" };
attempt("bound", { tag: "outer", next: counting.bind(bound) });
const callable: any = Object.assign(() => 0, { tag: "function", next: counting });
attempt("function", callable);
const listed: any = Object.assign([1], { tag: "array", next: counting });
attempt("array", listed);
attempt("proxy", new Proxy({ tag: "proxy", next: counting } as any, { get(t, key) { if (key === "next") log.push("trap"); return t[key]; } }));

function* steps() { yield "a"; yield "b"; yield "c"; }
attempt("generator", steps());
const own: any = steps();
own.next = () => ({ value: "own", done: false });
attempt("generator with own next", own);
const ownGetter: any = steps();
Object.defineProperty(ownGetter, "next", { get() { log.push("get"); return () => ({ value: "own getter", done: false }); } });
attempt("generator with own getter", ownGetter);
const restored: any = steps();
restored.next = () => ({ value: "deleted", done: false });
delete restored.next;
attempt("generator with own next deleted", restored);
const keyed: any = steps();
keyed.other = 1;
attempt("generator with another key", keyed);
function* patched() { yield "a"; }
patched.prototype.next = () => ({ value: "function prototype", done: false });
attempt("generator prototype", patched());
const moved: any = steps();
Object.setPrototypeOf(moved, { next: () => ({ value: "moved", done: false }) });
attempt("generator moved", moved);
class Range { *[Symbol.iterator]() { yield 0; yield 1; } }
const [x, y] = new Range() as any;
flush("generator method", x, y);

// Iterators whose shape is another one at every opening.
let total = 0;
for (let i = 0; i < 2000; i++) {
  const it: any = { [`key${i % 97}`]: i };
  if (i % 3 === 0) it.tag = i;
  if (i % 5 === 0) Object.defineProperty(it, "next", { get() { return () => ({ value: i, done: false }); } });
  else it.next = () => ({ value: i, done: false });
  const [p, q] = over(it);
  total += p + q;
}
flush("varied", total);
