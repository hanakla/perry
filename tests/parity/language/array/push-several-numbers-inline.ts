// `push` with several arguments, on arrays of every kind.
const log = (...a: unknown[]): void => console.log(...a);
const kept: number[] = [];
function numbers(a: number[], n: number): string {
  let last = 0;
  for (let i = 0; i < n; i++) last = a.push(i, i + 0.5, -i);
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i];
  return [last, a.length, sum, a[0], a[a.length - 1]].join(" ");
}
log("parameter", numbers([], 100));
for (let i = 0; i < 100; i++) kept.push(i, i * 2);
kept.length = 3;
log("module", kept.push(7, 8), kept.join());

// Values of every kind, and an array whose kind they change.
const mixed: unknown[] = [];
for (let i = 0; i < 20; i++) mixed.push(i, "s" + i, { i }, null, undefined, NaN, -0, true);
log("mixed", mixed.length, JSON.stringify(mixed.slice(-8)), Object.is(mixed[6], -0));
const changing: any[] = [1, 2, 3];
changing.push(4, 5);
changing.push("six", 7);
changing.push(8, 9);
log("changing", changing.join());

// Holes, a length past the store, a sparse array.
const holes: any[] = new Array(3);
holes.push(1, 2);
log("holes", holes.length, 0 in holes, holes.join());
const long: any[] = [];
long.length = 5;
long.push(1, 2);
log("long", long.length, JSON.stringify(long));
const sparse: any[] = [];
sparse[4294967290] = "x";
log("sparse", sparse.push(1, 2), sparse[4294967291], sparse[4294967292]);
const full: any[] = [];
full.length = 4294967294;
try {
  full.push(1, 2, 3);
} catch (e) {
  log("full", (e as Error).constructor.name, full.length, full[4294967294], (full as any)["4294967296"]);
}

// Arrays that are not ordinary.
function attempt(name: string, a: any): void {
  let result: unknown;
  try {
    result = a.push(1, 2);
  } catch (e) {
    result = (e as Error).constructor.name;
  }
  log(name, result, JSON.stringify(a));
}
function typed(name: string, a: number[]): void {
  let result: unknown;
  try {
    result = a.push(1, 2);
  } catch (e) {
    result = (e as Error).constructor.name;
  }
  log(name, result, JSON.stringify(a));
}
for (const f of [attempt, typed]) {
  f("frozen", Object.freeze([0]) as any);
  f("sealed", Object.seal([0]));
  f("fixed", Object.preventExtensions([0]));
  f("read-only length", Object.defineProperty([0], "length", { writable: false }));
  f("object", { 0: 0 } as any);
  class Stack extends Array<number> {}
  f("subclass", new Stack());
  class Loud extends Array<number> {
    push(...v: number[]): number {
      return -super.push(...v);
    }
  }
  f("override", new Loud());
  const own: any = [0];
  own.push = (...v: number[]) => "own " + v.join();
  f("own", own);
}

// The arguments change the array before it is read.
let a: number[] = [1, 2, 3];
log("cut", a.push((a.length = 0), 5), a.join());
const first = a;
log("replaced", a.push((a = [9]).length, 6), a.join(), first.join());
const steps: string[] = [];
const seen = new Proxy([] as number[], {
  get: (t, k, r) => (steps.push("get " + String(k)), Reflect.get(t, k, r)),
  set: (t, k, v, r) => (steps.push("set " + String(k)), Reflect.set(t, k, v, r)),
});
seen.push(1, 2);
log("proxy", steps.join(", "));
