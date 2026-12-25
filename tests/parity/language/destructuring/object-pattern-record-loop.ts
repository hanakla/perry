// `const { x, y } = rows[i]` in a loop: the pattern reads what `rows[i].x`
// reads, for plain records and for every element that is something else.

// `f` is called as a value, so that each case runs the one body of `f` and not
// a copy that knows its argument.
function attempt(name: string, f: (...args: any[]) => unknown, ...args: any[]): void {
  try {
    console.log(name, f(...args));
  } catch (e) {
    console.log(name, (e as Error).constructor.name, (e as Error).message);
  }
}
const log: string[] = [];
const parsed = (): any => JSON.parse('[{"x":1,"y":2},{"x":3,"y":4},{"x":5,"y":6}]');

function sum(rows: any): any {
  let t: any = 0;
  for (let i = 0; i < rows.length; i++) {
    const { x, y } = rows[i];
    t += x + y;
  }
  return t;
}

attempt("records", sum, parsed());

// The first record admits the fast loop. A later element that is no such
// record leaves for the loop as written, which throws or runs its code there.
attempt("key order", sum, [{ x: 1, y: 2 }, { y: 20, x: 10 }]);
attempt("strings", sum, [{ x: 1, y: 2 }, { x: "a", y: "b" }]);
attempt("null", sum, [{ x: 1, y: 2 }, null]);
attempt("undefined", sum, [{ x: 1, y: 2 }, undefined]);
attempt("hole", sum, [{ x: 1, y: 2 }, , { x: 1, y: 2 }]);
const getters = {
  get x() {
    log.push("x");
    return 10;
  },
  get y() {
    log.push("y");
    return 20;
  },
};
attempt("getters", sum, [{ x: 1, y: 2 }, getters, { x: 3, y: 4 }]);
const proxy = new Proxy({ x: 7, y: 8 }, {
  get(target: any, key) {
    log.push("trap " + String(key));
    return target[key];
  },
});
attempt("proxy", sum, [{ x: 1, y: 2 }, proxy]);
console.log(log.join());

// The conversion of an operand replaces the next element.
const rows: any[] = [{ x: 1, y: 2 }, { x: 1, y: 2 }, { x: 3, y: 4 }];
rows[1].x = {
  valueOf() {
    rows[2] = { x: 100, y: 200 };
    return 1;
  },
};
attempt("valueOf", sum, rows);

// KeyedBindingInitialization reads every name in order, used or not, so a
// pattern with an unused name must stay out of the fast loop: here the name is
// an inherited getter.
let unusedReads = 0;
const prototype = {
  get unused() {
    unusedReads++;
    return 1;
  },
};
const inheriting = parsed();
for (const row of inheriting) Object.setPrototypeOf(row, prototype);
function withUnused(rows: any): number {
  let t = 0;
  for (let i = 0; i < rows.length; i++) {
    const { x, unused } = rows[i];
    t += x;
  }
  return t;
}
attempt("unused name", withUnused, inheriting);
console.log(unusedReads);

// A name read twice and a second accumulator statement.
function twice(rows: any): number {
  let t = 0;
  for (let i = 0; i < rows.length; i++) {
    const { x, y } = rows[i];
    t += x * x + y;
    t += x;
  }
  return t;
}
attempt("two statements", twice, parsed());

// A name that the body writes must stay out of the fast loop, which has no
// variable for it.
function reassigned(rows: any): number {
  let t = 0;
  for (let i = 0; i < rows.length; i++) {
    let { x, y } = rows[i];
    x = x + 1;
    t += x * y;
  }
  return t;
}
attempt("reassigned", reassigned, parsed());

// Defaults, a rename, a computed key and rest keep their own lowering behind
// the inline test of the source.
function rich(rows: any, key: string): string {
  let out = "";
  for (let i = 0; i < rows.length; i++) {
    const { x: a = 9, [key]: b, z = "none", ...rest } = rows[i];
    out += `${a},${b},${z},${JSON.stringify(rest)};`;
  }
  return out;
}
attempt("defaults and rest", rich, [{ x: 1, y: 2 }, { y: 3, w: 4 }, { x: undefined, y: 5, z: 6 }], "y");
