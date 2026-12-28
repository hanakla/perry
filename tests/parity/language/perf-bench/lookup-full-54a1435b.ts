// perry-test: run-timeout=100
const log: string[] = [];
const over = (iterator: any): any => ({ [Symbol.iterator]: () => iterator });
const show = (name: string, value: number): void => console.log(name.padEnd(28) + value.toFixed(2));
// 1: read both values, 2: other values, 3: threw. The message follows, four characters in a number.
const attempt = (name: string, first: any, iterator: any): void => {
  let a: any, b: any;
  try { [a, b] = over(iterator); show(name, a === first ? 1 : 2); } catch (e) {
    show(name, 3);
    const m = (e as Error).message.slice(0, 72);
    for (let i = 0; i < m.length; i += 4) {
      let n = 0;
      for (let k = i; k < i + 4; k++) n = n * 128 + (k < m.length ? m.charCodeAt(k) & 127 : 32);
      show(`${name} msg ${String(i / 4).padStart(2, "0")}`, n);
    }
  }
};
function counting(this: any) { this.i = (this.i ?? 0) + 1; return { value: `${this.tag}${this.i}`, done: false }; }
const getter = { tag: "getter", get next() { log.push(`get ${this.tag}`); return counting; } };
attempt("getter", "getter1", getter);
class Counter { tag = "class"; i = 0; next(...args: any[]) { log.push(`${args.length}`); return counting.call(this); } }
class Late extends Counter { tag = "late"; next() { return super.next(); } }
attempt("class", "class1", new Counter());
attempt("derived", "late1", new Late());
const shadowed: any = new Counter();
shadowed.next = () => ({ value: "shadow", done: false });
attempt("shadowed", "shadow", shadowed);
const deleted: any = new Counter();
deleted.next = () => ({ value: "deleted", done: false });
delete deleted.next;
attempt("deleted", "class1", deleted);
