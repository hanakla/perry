// `p[0] + p[1] + p[2]` and `i < o.length; o[i]` over values nothing proves an
// array: one test may serve several reads only while nothing changes `p`.

// `f` is called as a value, so that each case runs the one body of `f` and not
// a copy that knows its argument.
function attempt(name: string, f: (...args: any[]) => unknown, ...args: any[]): void {
  try {
    console.log(name, f(...args));
  } catch (e) {
    console.log(name, (e as Error).constructor.name);
  }
}
const log: string[] = [];

function sum3(p: any): any {
  return p[0] + p[1] + p[2];
}
function dot(a: any, b: any): any {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function mixed(p: any, k: any): any {
  return (p[0] - p[1]) / k + p[2] * 2;
}

// Every operand is a Number: the shared test answers.
const tuple = JSON.parse("[1,2,3]");
attempt("numbers", sum3, tuple);
attempt("two arrays", dot, tuple, JSON.parse("[4,5,6]"));
attempt("another operand", mixed, tuple, 4);

// An operand of another type, or a sum that is NaN, leaves for the ordinary
// lowering. Each kind of value has to look like a NaN to the shared test.
attempt("nan", sum3, [NaN, 1, 2]);
attempt("late string", sum3, [1, 2, "c"]);
attempt("null and booleans", sum3, [null, true, false]);
attempt("bigints", dot, [1n, 2n, 3n], [4n, 5n, 6n]);
attempt("another operand is a string", mixed, tuple, "4");

// A receiver that is not a plain dense array leaves before any element is
// loaded.
attempt("short", sum3, [1, 2]);
attempt("typed array", sum3, new Float32Array([1.5, 2.5, 3.5]));
attempt("array-like", sum3, { 0: 1, 1: 2, 2: 3 });
attempt("string", sum3, "xyz");
attempt("null", sum3, null);
const inherits: any = [1, , 3];
Object.setPrototypeOf(inherits, { 1: 50, __proto__: Array.prototype });
attempt("hole with an inherited element", sum3, inherits);
const getter: any = [1, 2, 3];
Object.defineProperty(getter, 1, {
  get() {
    log.push("get 1");
    getter[2] = 30;
    return 20;
  },
});
attempt("getter", sum3, getter);
const proxy = new Proxy([1, 2, 3], {
  get(target: any, key) {
    log.push("trap " + String(key));
    return target[key];
  },
});
attempt("proxy", sum3, proxy);

// The conversion of the first operand replaces the third, and each operand is
// converted once, in order.
const converting: any[] = [
  {
    valueOf() {
      log.push("first");
      converting[2] = { valueOf: () => (log.push("third"), 1000) };
      return 1;
    },
  },
  { valueOf: () => (log.push("second"), 1) },
  2,
];
attempt("valueOf writes", sum3, converting);
console.log(log.join());

// One loop meets tuples of Numbers, a NaN, a String and Numbers again: what the
// first failure decides for the rest of the loop must not change a value.
function rows(o: any): string {
  let out = "";
  for (let i = 0; i < o.length; i++) {
    const p = o[i];
    const s = p[0] + p[1] + p[2];
    out += s + ",";
  }
  return out;
}
attempt("rows", rows, [[1, 2, 3], [NaN, 1, 1], [4, 5, 6], ["a", 2, 3], new Uint8Array([7, 8, 9]), [7, 8, 9]]);
attempt("rows of a record", rows, { length: 2, 0: [1, 2, 3], 1: [4, 5, 6] });
function sticky(o: any): number {
  let t = NaN;
  for (let i = 0; i < o.length; i++) {
    const p = o[i];
    t += p[0] + p[1] + p[2];
  }
  return t;
}
attempt("a sum that stays NaN", sticky, [[1, 2, 3], [4, 5, 6]]);

// A loop that reads the elements of `o` as tuples holds the address of `o`.
// Here a call in its body changes `o`.
function walk(o: any, step: (o: any, i: number) => void): string {
  let out = "";
  for (let i = 0; i < o.length; i++) {
    const p = o[i];
    const s = p[0] + p[1];
    out += s + ":" + o.length + " ";
    step(o, i);
    out += o[i] + ";";
    if (i > 12) break;
  }
  return out;
}
const fresh = (): any => JSON.parse("[[1,2],[3,4],[5,6],[7,8]]");
attempt("walk", walk, fresh(), () => {});
attempt("walk moves", walk, fresh(), (o: any, i: number) => {
  if (i < 3) for (let k = 0; k < 40; k++) o.push([k, k]);
});
attempt("walk defines", walk, fresh(), (o: any, i: number) => {
  Object.defineProperty(o, i + 1, { get: () => ["g", i], configurable: true });
});
attempt("walk object", walk, { length: 2, 0: "pq", 1: [1, 2] }, () => {});

// Stores that need no call leave the address held, so the length and the
// elements must be loaded again.
function inline(o: any): number {
  let t = 0;
  for (let i = 0; i < o.length; i++) {
    const p = o[i];
    t += p[0] + p[1];
    if (i === 1) o[3] = o[0];
    if (i === 2) o.length = 4;
  }
  return t;
}
attempt("inline stores", inline, JSON.parse("[[1,2],[3,4],[5,6],[7,8],[9,10],[11,12]]"));

// Only a key that is a small non-negative integer names a held element.
function keys(o: any, list: any): string {
  let out = "";
  for (let i = 0; i < list.length; i++) {
    const k = list[i];
    const p = o[k];
    if (p) {
      const s = p[0] + p[1];
      out += s;
    }
    out += ",";
  }
  return out;
}
attempt("keys", keys, fresh(), [0, -0, 1.5, -1, 3, 4, "1", NaN, 2 ** 31, 2 ** 32, null, "x"]);

// A call replaces the held binding itself.
let shared: any = fresh();
function swap(): number {
  shared = [[10, 20], [30, 40], [50, 60], [70, 80]];
  return 1;
}
function globals(): string {
  let out = "";
  for (let i = 0; i < shared.length; i++) {
    const p = shared[i];
    const s = p[0] + p[1];
    out += s + "/" + shared[swap()] + ";";
  }
  return out;
}
attempt("replaced", globals);

// The held binding names an array, then values that are none, each for two
// iterations, then an array again. What the loop knows of one value must not
// answer for the next.
const kinds: any[] = [
  [[1, 2], [3, 4], [5, 6]],
  new Float64Array([1.5, 2.5]),
  { 0: "ab", 1: "cd", length: 7 },
  "xyz",
  [[7, 8], [9, 10]],
];
function next(i: number): string {
  shared = kinds[(i >> 1) % kinds.length];
  return "";
}
function changing(): string {
  let out = "";
  for (let i = 0; i < 24; i++) {
    const p = shared[1];
    const s = p[0] + p[1];
    out += s + "/" + shared.length + next(i) + ">" + shared[1] + "/" + shared.length + ";";
  }
  return out;
}
attempt("changing kinds", changing);

// Collections move the arrays between two reads.
function churn(o: any): number {
  let t = 0;
  let junk: any[] = [];
  for (let i = 0; i < o.length; i++) {
    const p = o[i];
    junk.push({ i, s: "x" + i });
    if (junk.length > 50) junk = [];
    t += p[0] + p[1] + p[2];
    o[i] = [p[2], p[0], p[1]];
  }
  return t;
}
const big: any = JSON.parse(JSON.stringify(Array.from({ length: 20000 }, (_, i) => [i, i + 1, i + 2])));
let total = 0;
for (let r = 0; r < 10; r++) total += churn(big);
console.log(total, big[19999].join());

// A resumed activation enters the loop without its preheader, so it must not
// find an address there.
async function suspended(o: any): Promise<string> {
  let out = "";
  for (let i = 0; i < o.length; i++) {
    const p = o[i];
    const s = p[0] + p[1];
    out += s + ",";
    await null;
    if (i === 1) o.push([9, 9]);
    out += o[i] + ";";
  }
  return out;
}
suspended(fresh()).then((s) => console.log(s));
