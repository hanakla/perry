// perry-test: run-timeout=100
// ns per pattern, best of many short batches. With an argument, only the row of
// that name runs: one row per process keeps the rows from sharing type feedback.
const only = process.argv[2];
// A computed member anywhere in a program turns the single check off for all of
// it, so the user iterable is in bench-iterable.ts and not here.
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
  console.log(name.padEnd(28) + best.toFixed(2));
}
const assign = (p: any) => () => {
  let a: any, b: any;
  for (let i = 0; i < N; i++) { [a, b] = p; sink += a === b ? 1 : 0; }
};
const defaults = (p: any) => () => {
  for (let i = 0; i < N; i++) { const [a = 1, b = 2] = p; sink += a === b ? 1 : 0; }
};
const plain = [1, 2, 3];
function extra(): number { sink += 1; return sink; }
class Sub extends Set<number> {}
const withProperty: any = new Set([1, 2, 3]);
withProperty.extra = 1;
const large = new Set<number>();
for (let i = 0; i < 100000; i++) large.add(i);
const holes = new Set([0, 1, 2, 3, 4]);
holes.delete(0);
const long = "abcdefgh".repeat(100);
const set = new Set([1, 2, 3]);
const map = new Map([[1, 2], [3, 4], [5, 6]]);

run("assign array", assign([1, 2, 3]));
run("assign set", assign(set));
run("assign string", assign("xyz"));
run("default array", defaults([1, 2, 3]));
run("default set", defaults(set));
run("default string", defaults("xyz"));
// The second pull finds the end, so there is nothing to close.
const typed: Set<number> = set;
run("assign set typed", () => { let a: any, b: any; for (let i = 0; i < N; i++) { [a, b] = typed; sink += a === b ? 1 : 0; } });
run("default set runs code", () => { for (let i = 0; i < N; i++) { const [a = extra(), b = extra()] = set as any; sink += a === b ? 1 : 0; } });
run("default array runs code", () => { for (let i = 0; i < N; i++) { const [a = extra(), b = extra()] = plain as any; sink += a === b ? 1 : 0; } });
run("assign set exhausted", assign(new Set([1])));
run("assign string exhausted", assign("x"));
run("assign map", assign(map));
run("assign set subclass", assign(new Sub([1, 2, 3])));
run("assign set own property", assign(withProperty));
run("assign set 100000", assign(large));
run("assign set after delete", assign(holes));
run("assign string 800 bytes", assign(long));
run("assign string surrogates", assign("😀😁😂"));
run("assign typed array", assign(new Uint8Array([1, 2, 3])));
let r: any, first: any;
run("rest set", () => { for (let i = 0; i < N; i++) { [first, ...r] = set as any; sink += r.length; } });
const target: any = { set x(v: any) { sink += 1; } };
run("setter set", () => { for (let i = 0; i < N; i++) { [target.x, target.x] = set as any; } });
if (sink === 0.5) console.log(sink);
