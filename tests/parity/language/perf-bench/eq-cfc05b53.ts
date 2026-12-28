// perry-test: run-timeout=100
// `===` and `!==` of values whose kind is not known where the comparison is compiled.
const N = 2000; let sink = 0;
const one = { v: 1 };
const objs: any[] = [], same: any[] = [], triples: any[][] = [], numTriples: number[][] = [], strs: any[] = [], shorts: any[] = [], bigs: any[] = [], mixed: any[] = [], syms: any[] = [], nulls: any[] = [];
const text: any = "a string of some length 7", short: any = "ab7", big: any = 7n, sym: any = Symbol("s");
for (let i = 0; i < N; i++) {
  objs.push({ i }); same.push(one); triples.push([{ i }, { i }, one]); numTriples.push([i, i + 1, i + 2]);
  strs.push("a string of some length " + (i % 10)); shorts.push("ab" + (i % 10)); bigs.push(BigInt(i % 10)); syms.push(i % 10 ? Symbol("s") : sym);
  mixed.push(i % 4 === 0 ? { i } : i % 4 === 1 ? i : i % 4 === 2 ? "ab" + i : null); nulls.push(i % 2 ? null : { i });
}
function objectsDiffer() { let t = 0; for (let i = 0; i < N; i++) if (objs[i] !== one) t++; return t; }
function objectsSame() { let t = 0; for (let i = 0; i < N; i++) if (same[i] === one) t++; return t; }
function threeOfEach() { let t = 0; for (let i = 0; i < N; i++) { const a = triples[i]; if (a[0] !== one) t++; if (a[1] !== one) t++; if (a[2] !== one) t++; } return t; }
function threeNumbers() { let t = 0; for (let i = 0; i < N; i++) { const a = numTriples[i]; if (a[0] !== 1) t++; if (a[1] !== 1) t++; if (a[2] !== 1) t++; } return t; }
function arraysDiffer() { let t = 0; for (let i = 0; i < N; i++) if (triples[i] !== numTriples[i]) t++; return t; }
function stringsEqual() { let t = 0; for (let i = 0; i < N; i++) if (strs[i] === text) t++; return t; }
function shortStringsEqual() { let t = 0; for (let i = 0; i < N; i++) if (shorts[i] === short) t++; return t; }
function bigintsEqual() { let t = 0; for (let i = 0; i < N; i++) if (bigs[i] === big) t++; return t; }
function symbolsEqual() { let t = 0; for (let i = 0; i < N; i++) if (syms[i] === sym) t++; return t; }
function mixedAgainstObject() { let t = 0; for (let i = 0; i < N; i++) if (mixed[i] !== one) t++; return t; }
function objectAgainstNull() { let t = 0; for (let i = 0; i < N; i++) if (nulls[i] !== null) t++; return t; }
function objectAgainstString() { let t = 0; for (let i = 0; i < N; i++) if (objs[i] !== text) t++; return t; }
const cases: [string, () => number][] = [
  ["two different objects", objectsDiffer],
  ["the same object", objectsSame],
  ["three elements of each inner array", threeOfEach],
  ["three numbers of each inner array", threeNumbers],
  ["two different arrays", arraysDiffer],
  ["two strings", stringsEqual],
  ["two short strings", shortStringsEqual],
  ["two bigints", bigintsEqual],
  ["two symbols", symbolsEqual],
  ["objects, numbers, strings and null against an object", mixedAgainstObject],
  ["an object or null against null", objectAgainstNull],
  ["an object against a string", objectAgainstString],
];
for (const [, f] of cases) sink += f();
let garbage: any[] = []; for (let i = 0; i < 900000; i++) { garbage.push({ i, a: [i] }); if (garbage.length === 1000) garbage = []; }
for (const [name, f] of cases) { for (let i = 0; i < 60; i++) sink += f(); let b = 1e9; for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 20; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); } console.log(name + "\t" + b.toFixed(1)); }
if (sink === 0.5) console.log(sink, garbage.length);
