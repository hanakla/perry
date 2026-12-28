// perry-test: run-timeout=100
// ns per pattern over strings, best of many short batches. A batch grows until
// it takes 0.1 ms, so a slow case ends as soon as a fast one.
let sink = 0;
function run(name: string, f: (n: number) => void): void {
  let n = 1, best = Infinity;
  const end = performance.now() + 60;
  while (performance.now() < end) {
    const t = performance.now();
    f(n);
    const ms = performance.now() - t;
    if (ms < 0.1) { n *= 2; continue; }
    best = Math.min(best, (ms * 1e6) / n);
  }
  console.log(name.padEnd(28) + best.toFixed(2));
}
const both = (name: string, p: any): void => {
  run("assign " + name, (n) => { let a: any, b: any; for (let i = 0; i < n; i++) { [a, b] = p; sink += a === b ? 1 : 0; } });
  run("default " + name, (n) => { for (let i = 0; i < n; i++) { const [a = 1, b = 2] = p; sink += a === b ? 1 : 0; } });
};
let built = "";
for (let i = 0; i < 10; i++) built += String.fromCharCode(97 + i);
const typed: string = built, short: string = ["x", "yz"].join(""), wide: string = "éèàü".repeat(2);
// A loop of its own for each, so that Node sees one kind of source.
run("typed heap", (n) => { let a = "", b = ""; for (let i = 0; i < n; i++) { [a, b] = typed; sink += a === b ? 1 : 0; } });
run("typed short", (n) => { let a = "", b = ""; for (let i = 0; i < n; i++) { [a, b] = short; sink += a === b ? 1 : 0; } });
run("typed accents", (n) => { let a = "", b = ""; for (let i = 0; i < n; i++) { [a, b] = wide; sink += a === b ? 1 : 0; } });
run("literal", (n) => { for (let i = 0; i < n; i++) { const [a = 1, b = 2] = "xy"; sink += a === (b as any) ? 1 : 0; } });
run("one element", (n) => { for (let i = 0; i < n; i++) { const [a] = typed; sink += a === "b" ? 1 : 0; } });
run("eight elements", (n) => { for (let i = 0; i < n; i++) { const [a, b, c, d, e, f, g, h] = typed; sink += a === h ? 1 : 0; } });
both("short", short);
both("heap", "abcdefghij".slice(1));
both("concatenated", built);
both("800 bytes", "abcdefgh".repeat(100));
both("80000 bytes", "abcdefgh".repeat(10000));
both("accents", wide);
both("surrogate pairs", "😀😁😂");
both("exhausted", "x");
both("empty", ["", ""].join(""));
both("array", [1, 2, 3]);
// These take the iterator steps.
both("lone surrogates", "\ud83d-\ud83d");
both("String object", new String("xyz"));
both("typed array", new Uint8Array([1, 2, 3]));
if (sink === 0.5) console.log(sink);
