// perry-test: run-timeout=100
// ns per use of an iterator written in JavaScript, best of many short batches.
// With an argument, only the row of that name runs.
const only = process.argv[2];
let sink = 0;
const N = 1000;
function run(name: string, f: () => void): void {
  if (only !== undefined && only !== name) return;
  for (let i = 0; i < 200; i++) f();
  let best = 1e9;
  const end = performance.now() + 60;
  while (performance.now() < end) {
    const t = performance.now();
    f();
    best = Math.min(best, ((performance.now() - t) * 1e6) / N);
  }
  console.log(name.padEnd(32) + best.toFixed(2));
}
const assign = (p: any) => () => {
  let a: any, b: any;
  for (let i = 0; i < N; i++) { [a, b] = p; sink += a === b ? 1 : 0; }
};
const object = (step: (i: number) => any, close = false): any => ({
  [Symbol.iterator]() {
    let i = 0;
    const next = () => step(i++);
    return close ? { next, return: () => ({}) } : { next };
  },
});
const gen: any = { *[Symbol.iterator]() { yield 1; yield 2; yield 3; } };
const cleanup: any = { *[Symbol.iterator]() { try { yield 1; yield 2; yield 3; } finally { sink++; } } };
const two: any = { *[Symbol.iterator]() { yield 1; yield 2; } };
class Pair { a = 1; b = 2; *[Symbol.iterator]() { yield this.a; yield this.b; yield 0; } }
class Counter { i = 0; next() { return { value: this.i++, done: false }; } }
class Parent { get done() { return false; } value: number; constructor(v: number) { this.value = v; } }

run("generator", assign(gen));
run("generator finally", assign(cleanup));
run("generator class", assign(new Pair()));
run("generator exhausted", () => { let a: any, b: any, c: any; for (let i = 0; i < N; i++) { [a, b, c] = two; sink += a === b ? 1 : 0; } });
run("generator for-of break", () => { for (let i = 0; i < N; i++) { for (const x of gen) { sink += x; break; } } });
run("generator spread", () => { for (let i = 0; i < N; i++) sink += [...gen].length; });
run("object", assign(object((i) => ({ value: i, done: false }))));
run("object with return", assign(object((i) => ({ value: i, done: false }), true)));
run("object class next", assign({ [Symbol.iterator]: () => new Counter() }));
run("result without done", assign(object((i) => ({ value: i }))));
run("result with getter", assign(object((i) => ({ get done() { return false; }, value: i }))));
run("result inherited getter", assign(object((i) => new Parent(i))));
run("result other shape each step", assign(object((i) => (i % 2 ? { value: i, done: false } : { x: 1, value: i, done: false }))));
const names = Array.from({ length: 64 }, (_, i) => `k${i}`);
let turn = 0;
run("result 64 shapes", assign(object((i) => { const r: any = {}; r[names[turn++ & 63]] = 1; r.value = i; r.done = false; return r; })));
run("result 64 shapes, no done", assign(object((i) => { const r: any = {}; r[names[turn++ & 63]] = 1; r.value = i; return r; })));
run("result proxy", assign(object((i) => new Proxy({ value: i, done: false }, {}))));
run("symbol read own", () => { let n = 0; for (let i = 0; i < N; i++) if (gen[Symbol.iterator]) n++; sink += n; });
run("symbol read class", () => { const p: any = new Pair(); let n = 0; for (let i = 0; i < N; i++) if (p[Symbol.iterator]) n++; sink += n; });
run("array", assign([1, 2, 3]));
run("map", assign(new Map([[1, 2], [3, 4]])));
if (sink === 0.5) console.log(sink);
