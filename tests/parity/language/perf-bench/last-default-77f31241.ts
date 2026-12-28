// perry-test: run-timeout=100
// ns per pattern whose defaults run code, best of many short batches.
let sink = 0;
const N = 1000;
function run(name: string, f: () => void): void {
  for (let i = 0; i < 200; i++) f();
  let best = 1e9;
  const end = performance.now() + 100;
  while (performance.now() < end) {
    const t = performance.now();
    f();
    best = Math.min(best, ((performance.now() - t) * 1e6) / N);
  }
  console.log(name.padEnd(28) + best.toFixed(2));
}
function extra(): number { sink += 1; return sink; }
const one: any = JSON.parse("[1]");
const two: any = JSON.parse("[1, 2]");
const none: any = JSON.parse("[]");
const last = (p: any) => () => { for (let i = 0; i < N; i++) { const [a, b = extra()] = p; sink += a === b ? 1 : 0; } };
const assigned = (p: any) => () => { let a: any, b: any; for (let i = 0; i < N; i++) { [a, b = extra()] = p; sink += a === b ? 1 : 0; } };
run("last, needed", last(one));
run("last, not needed", last(two));
run("last assigned, needed", assigned(one));
run("only one, needed", () => { for (let i = 0; i < N; i++) { const [a = extra()] = none; sink += a & 1; } });
run("first, needed", () => { for (let i = 0; i < N; i++) { const [a = extra(), b] = none; sink += a === b ? 1 : 0; } });
run("plain", () => { for (let i = 0; i < N; i++) { const [a, b] = two; sink += a === b ? 1 : 0; } });
if (sink === 0.5) console.log(sink);
