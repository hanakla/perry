// perry-test: run-timeout=100
// Concatenations that leave the short path: long results, texts outside ASCII, lone surrogates and other kinds of values.
const N = 2000; let sink = 0;
const text = (n: number, i: number): string => ("abcdefghijklmnopqrstuvwxyz".repeat(30) + i).slice(-n);
const fill = <T>(make: (i: number) => T): T[] => Array.from({ length: N }, (_, i) => make(i));
const s100 = fill((i) => text(100, i)), s300 = fill((i) => text(300, i)), s500 = fill((i) => text(500, i)), s600 = fill((i) => text(600, i));
const s30 = fill((i) => text(30, i)), kana = fill((i) => "日本語" + (i % 50)), lone = fill((i) => "\ud800" + (i % 50));
const objects = fill((i) => ({ toString: () => "o" + (i % 50) })) as any[], bigs = fill((i) => BigInt(i)) as any[];
const bools = fill((i) => i % 2 === 0) as any[], none = fill((i) => (i % 2 ? null : undefined)) as any[];
const cases: [string, () => number][] = [
  ["a${s100}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${s100[i]}b`.length; return t; }],
  ["a${s300}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${s300[i]}b`.length; return t; }],
  ["a${s600}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${s600[i]}b`.length; return t; }],
  ["a${s600}", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${s600[i]}`.length; return t; }],
  ["${i}:${s600}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${i}:${s600[i]}`.length; return t; }],
  ["${s500}:${s30}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${s500[i]}:${s30[i]}`.length; return t; }],
  ["${s300}${s300}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${s300[i]}${s300[i]}`.length; return t; }],
  ["${s30}${s30}${s30}${s30}${s500}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${s30[i]}${s30[i]}${s30[i]}${s30[i]}${s500[i]}`.length; return t; }],
  ["a${kana}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${kana[i]}b`.length; return t; }],
  ["日${i}本", () => { let t = 0; for (let i = 0; i < N; i++) t += `日${i}本`.length; return t; }],
  ["a${lone}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${lone[i]}b`.length; return t; }],
  ["a${object}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${objects[i]}b`.length; return t; }],
  ["a + object", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a" + objects[i]).length; return t; }],
  ["a${bigint}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${bigs[i]}b`.length; return t; }],
  ["a${boolean}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${bools[i]}b`.length; return t; }],
  ["a${null or undefined}", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${none[i]}`.length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 200; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(34) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
