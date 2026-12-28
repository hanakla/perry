// perry-test: run-timeout=100
// The parts of a pattern over an own iterator, each in a loop of its own.
const only = process.argv[2]; let sink = 0; const N = 1000;
function run(name: string, f: () => void): void {
  if (only !== undefined && only !== name) return;
  for (let i = 0; i < 200; i++) f();
  let best = 1e9; const end = performance.now() + (only === undefined ? 250 : 7000);
  while (performance.now() < end) { const t = performance.now(); f(); best = Math.min(best, ((performance.now() - t) * 1e6) / N); }
  console.log(name.padEnd(28) + best.toFixed(2));
}
const gen: any = { *[Symbol.iterator]() { yield 1; yield 2; yield 3; } };
const two: any = { *[Symbol.iterator]() { yield 1; yield 2; } };
const plain: any = { [Symbol.iterator]() { let i = 0; return { next() { i++; return { value: i, done: i > 3 }; } }; } };
const closing: any = { [Symbol.iterator]() { let i = 0; return { next() { i++; return { value: i, done: i > 3 }; }, return() { return {}; } }; } };
class Pair { a = 1; b = 2; *[Symbol.iterator]() { yield this.a; yield this.b; } }
const pair: any = new Pair();
const assign = (p: any) => () => { let a: any, b: any; for (let i = 0; i < N; i++) { [a, b] = p; sink += a === b ? 1 : 0; } };
run("generator", assign(gen));
run("generator, exhausted", () => { let a: any, b: any, c: any; for (let i = 0; i < N; i++) { [a, b, c] = two; sink += a === b ? 1 : 0; } });
run("generator class", assign(pair));
run("object next", assign(plain));
run("object next and return", assign(closing));
run("generator by hand", () => { for (let i = 0; i < N; i++) { const it = gen[Symbol.iterator](); const a = it.next().value; const b = it.next().value; it.return(); sink += a === b ? 1 : 0; } });
run("create generator", () => { for (let i = 0; i < N; i++) { const it = gen[Symbol.iterator](); if (it === null) sink++; } });
run("for-of break", () => { for (let i = 0; i < N; i++) { let n = 0; for (const x of gen) { sink += x; if (++n === 2) break; } } });
if (sink === 0.5) console.log(sink);
