// perry-test: run-timeout=100
// ns per operation: patterns that step a generator the compiler knows. `one` keeps one
// generator on the stack of its function, `two` pulls twice, `loop` is a `for...of`.
// main fails now and then in the first five; a round that throws is not counted.
let sink = 0;
let a: any, b: any;
function run(name: string, f: () => void): void {
  const warm = performance.now() + 60;
  while (performance.now() < warm) try { f(); } catch {}
  let best = 1e9;
  const end = performance.now() + 200;
  while (performance.now() < end) {
    const t = performance.now();
    try { for (let k = 0; k < 10; k++) f(); } catch { continue; }
    best = Math.min(best, (performance.now() - t) * 1e3);
  }
  console.log(name.padEnd(24) + best.toFixed(2));
}
function* numbers(): any { yield 1; yield 2; yield 3; }
function* objects(): any { yield { x: 1 }; yield { x: 2 }; }
function* delegating(): any { yield* numbers(); }
function one(): number { let first: any; [first] = numbers(); return first; }
function declared(): number { const [first] = numbers(); return first; }
function object(): number { const [first] = objects(); return first.x; }
function delegated(): number { const [first] = delegating(); return first; }
function two(): number { const [first, second] = numbers(); return first + second; }
function loop(): number { let sum = 0; for (const x of numbers()) sum += x; return sum; }
run("one global", () => { for (let i = 0; i < 100; i++) [a] = numbers(); });
run("one", () => { for (let i = 0; i < 100; i++) sink += one(); });
run("one declared", () => { for (let i = 0; i < 100; i++) sink += declared(); });
run("one object", () => { for (let i = 0; i < 100; i++) sink += object(); });
run("one delegated", () => { for (let i = 0; i < 100; i++) sink += delegated(); });
run("two", () => { for (let i = 0; i < 100; i++) sink += two(); });
run("loop", () => { for (let i = 0; i < 100; i++) sink += loop(); });
if (sink < 0) console.log(sink, a, b);
