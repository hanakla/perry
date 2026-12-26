// What `next` returns: `done` is read once per step, then `value` once, unless
// the step is done or the pattern skips the element. The object may have any
// shape, and another one at every step.
let log: string[] = [];
const flush = (label: string, ...values: unknown[]): void => {
  console.log(label, ...values, log.length ? `[${log.join(" ")}]` : "");
  log = [];
};
const over = (results: any[]): any => {
  let i = 0;
  return { [Symbol.iterator]() { return this; }, next: () => results[i++], return() { log.push("return"); return {}; } };
};
const watched = (name: string, done: any, value: any): any => ({
  get value() { log.push(`${name}.value`); return value; },
  get done() { log.push(`${name}.done`); return done; },
});

const [a, , b] = over([watched("a", false, 1), watched("b", 0, 2), watched("c", "", 3)]);
flush("getters", a, b);
const [c, d, e] = over([watched("a", null, 1), watched("b", "yes", 2), watched("c", false, 3)]);
flush("done ends it", c, d, e);

class Step { get done() { log.push("inherited done"); return this.end; } end: boolean; value: any; constructor(end: boolean, value: any) { this.end = end; this.value = value; } }
class Late extends Step { }
let f: any, g: any, h: any;
[f, g, h] = over([new Step(false, "x"), new Late(false, "y"), new Late(true, "z")]);
flush("class", f, g, h);
const parent = { done: false, value: "parent" };
const child = Object.create(parent, { own: { value: 1 } });
const [i, j] = over([child, Object.create(watched("parent", false, "deep"))]);
flush("inherited", i, j);
const bare = Object.create(null);
bare.value = "null prototype";
const [k, l] = over([{}, bare]);
flush("absent", k, l);

const many: any = {};
for (let n = 0; n < 40; n++) many[`key${n}`] = n;
many.value = "many";
const deleted: any = { done: true, extra: 1, value: "deleted" };
delete deleted.done;
const listed: any = [1, 2];
listed.value = "array";
const called: any = () => 0;
called.value = "function";
const proxied = new Proxy({ value: "proxy" } as any, { get(t, key) { log.push(`get ${String(key)}`); return t[key]; } });
const frozen = Object.freeze({ value: "frozen", done: false });
const [m, n, o, p, q, r] = over([many, deleted, listed, called, proxied, frozen]);
flush("kinds", m, n, o, p, q, r);

let replaced = 0;
const changing: any = { get done() { Object.defineProperty(changing, "value", { value: ++replaced, configurable: true }); return false; }, value: 0 };
const [s, t] = over([changing, changing]);
flush("done changes value", s, t);

// Shapes that never repeat, long enough to collect while a result is read.
function varied(count: number): any {
  let i = 0;
  return {
    [Symbol.iterator]() { return this; },
    next() {
      const step: any = {};
      step[`p${i % 97}`] = [i];
      if (i % 3) step.done = i >= count;
      step.value = i % 5 ? { i } : `s${i}`;
      if (i % 3 === 0 && i >= count) step.done = true;
      i++;
      return step;
    },
  };
}
let sum = 0;
for (const x of varied(20000)) sum += typeof x === "string" ? Number(x.slice(1)) : x.i;
flush("varied", sum, Array.from(varied(5)).length, [...varied(7)].length);

for (const [label, result] of [["number", 1], ["undefined", undefined], ["string", "ab"]] as any) {
  try { const [x] = over([result]); flush(label, x); } catch (error) { flush(label, (error as Error).name); }
}
try {
  const [x] = over([{ get done() { throw new Error("done"); }, get value() { log.push("value"); return 1; } }]);
  flush("throws", x);
} catch (error) { flush("throws", (error as Error).message); }
