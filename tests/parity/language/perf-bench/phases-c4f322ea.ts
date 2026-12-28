// perry-test: run-timeout=100
// ns per operation: the phases of the iterator protocol, for each kind of source.
//   none   [] = p          open + close
//   one    [a] = p         open + 1 step + close
//   two    [a, b] = p      open + 2 steps + close
//   ten    ten elements    open + 10 steps + close
//   end    [a] = empty     open + the step that finds the end
//   again  [] = iterator   open on an iterator, which returns itself, + close
//   break, loop, spread, from, rest: other consumers of the same source
let sink = 0;
let a: any, b: any, r: any;
const N = 100;
function run(name: string, f: () => void): void {
  const warm = performance.now() + 15;
  while (performance.now() < warm) f();
  let best = 1e9;
  const end = performance.now() + 25;
  while (performance.now() < end) {
    const t = performance.now();
    for (let k = 0; k < 10; k++) f();
    best = Math.min(best, ((performance.now() - t) * 1e5) / N);
  }
  console.log(name.padEnd(24) + best.toFixed(2));
}
const twelve = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const counting = (limit: number, close: boolean): any => ({
  [Symbol.iterator]() {
    let i = 0;
    const next = () => (i < limit ? { value: ++i, done: false } : { value: undefined, done: true });
    return close ? { next, return: () => ({ value: undefined, done: true }) } : { next };
  },
});
class Counter {
  i = 0;
  limit: number;
  constructor(limit: number) { this.limit = limit; }
  next(): any { return this.i < this.limit ? { value: ++this.i, done: false } : { value: undefined, done: true }; }
}
const classCounting = (limit: number): any => ({ [Symbol.iterator]: () => new Counter(limit) });
const generated = (limit: number): any => ({ *[Symbol.iterator]() { for (let i = 1; i <= limit; i++) yield i; } });
class Generated {
  limit: number;
  constructor(limit: number) { this.limit = limit; }
  *[Symbol.iterator](): any { for (let i = 1; i <= this.limit; i++) yield i; }
}
class Sub extends Set<number> {}
const text = "abcdefghijkl";
const sources: [string, any, any, any][] = [
  ["set", new Set(twelve), new Set(), new Set(twelve).values()],
  ["map", new Map(twelve.map((x) => [x, x] as [number, number])), new Map(), new Map([[1, 1]]).entries()],
  ["string", text, "", null],
  ["string 804", text.repeat(67), "", null],
  ["generator", generated(12), generated(0), null],
  ["generator class", new Generated(12), new Generated(0), null],
  ["object", counting(12, false), counting(0, false), null],
  ["object return", counting(12, true), counting(0, true), null],
  ["object class", classCounting(12), classCounting(0), null],
  ["set subclass", new Sub(twelve), new Sub(), null],
  ["typed array", new Uint8Array(twelve), new Uint8Array(0), null],
];
for (const [name, p, empty, iterator] of sources) {
  run(`${name} none`, () => { for (let i = 0; i < N; i++) { [] = p; } });
  run(`${name} one`, () => { for (let i = 0; i < N; i++) { [a] = p; } });
  run(`${name} two`, () => { for (let i = 0; i < N; i++) { [a, b] = p; } });
  run(`${name} ten`, () => { for (let i = 0; i < N; i++) { [a, , , , , , , , , b] = p; } });
  run(`${name} end`, () => { for (let i = 0; i < N; i++) { [a] = empty; } });
  if (iterator !== null) run(`${name} again`, () => { for (let i = 0; i < N; i++) { [] = iterator; } });
  run(`${name} break`, () => { for (let i = 0; i < N; i++) { for (const x of p) { a = x; break; } } });
  run(`${name} loop`, () => { for (let i = 0; i < N; i++) { for (const x of p) a = x; } });
  run(`${name} spread`, () => { for (let i = 0; i < N; i++) { r = [...p]; } });
  run(`${name} from`, () => { for (let i = 0; i < N; i++) { r = Array.from(p); } });
  run(`${name} rest`, () => { for (let i = 0; i < N; i++) { [...r] = p; } });
  sink += (a === b ? 1 : 0) + r.length;
}
if (sink === 0.5) console.log(sink);
