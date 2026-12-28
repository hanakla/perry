// perry-test: run-timeout=100
// Generated: the steps of a concatenation of two operands, of a read of one character, and of ===.
const N = 1000; let sink = 0;
const fill = <T>(make: (i: number) => T): T[] => Array.from({ length: N }, (_, i) => make(i));
const rows: { id: number }[] = JSON.parse(JSON.stringify(fill((i) => ({ id: i })))), nums = fill((i) => i);
const text = (n: number, seed: number): string[] => fill((i) => ("abcdefghijklmnopqrstuvwxyzabcdefghij" + (1000 + (i * seed) % 1000)).slice(-n));
const names = fill((i) => "name" + (i * 7919 % 1000)), two = fill((i) => "a" + (i % 9)), three = fill((i) => "ab" + (i % 9));
const seven = text(7, 1), sevenB = text(7, 7), sevenSame = seven.slice(), sevenCopy = text(7, 1), twelve = text(12, 1), twelveB = text(12, 7);
const thirty = text(30, 1), thirtyB = text(30, 7), thirtyCopy = text(30, 1);
const readyK = fill((i) => "k" + i), readyName = fill((i) => "name-" + i), ready24 = text(24, 1);
const line = "the quick brown fox jumps over the lazy dog, ".repeat(30).slice(0, N), chars = Array.from(line);
const kept: string[] = fill(() => ""), pair: { a: number; b: number }[] = [];
const at = (s: string): number => s.charCodeAt(s.length >> 1);
const cases: [string, () => number][] = [
  ['loop: rows[].id', () => { let t = 0; for (const r of rows) { t += r.id; } return t; }],
  ['loop: nums[i]', () => { let t = 0; for (let i = 0; i < N; i++) { t += nums[i]; } return t; }],
  ['loop: names[i].length', () => { let t = 0; for (let i = 0; i < N; i++) { t += names[i].length; } return t; }],
  ['read: at(inline string)', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(readyK[i]); } return t; }],
  ['read: at(heap string)', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(readyName[i]); } return t; }],
  ['read: at(24 characters)', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(ready24[i]); } return t; }],
  ['"k" + i, inline result', () => { let t = 0; for (let i = 0; i < N; i++) { t += at("k" + i); } return t; }],
  ['"k" + nums[i], inline result', () => { let t = 0; for (let i = 0; i < N; i++) { t += at("k" + nums[i]); } return t; }],
  ['"k" + r.id, inline result', () => { let t = 0; for (const r of rows) { t += at("k" + r.id); } return t; }],
  ['"k" + r.id, length only', () => { let t = 0; for (const r of rows) { t += ("k" + r.id).length; } return t; }],
  ['"k" + three digits, inline result', () => { let t = 0; for (let i = 0; i < N; i++) { t += at("k" + (100 + i % 900)); } return t; }],
  ['2 + 3 inline, inline result', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(two[i] + three[i]); } return t; }],
  ['"abcde" + i', () => { let t = 0; for (let i = 0; i < N; i++) { t += at("abcde" + i); } return t; }],
  ['"abcde" + three digits', () => { let t = 0; for (let i = 0; i < N; i++) { t += at("abcde" + (100 + i % 900)); } return t; }],
  ['"abcde" + three digits, length only', () => { let t = 0; for (let i = 0; i < N; i++) { t += ("abcde" + (100 + i % 900)).length; } return t; }],
  ['"abcde" + 7 digits', () => { let t = 0; for (let i = 0; i < N; i++) { t += at("abcde" + (1000000 + i)); } return t; }],
  ['7 heap + 3 inline', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(seven[i] + three[i]); } return t; }],
  ['7 heap + literal', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(seven[i] + ","); } return t; }],
  ['literal + 7 heap', () => { let t = 0; for (let i = 0; i < N; i++) { t += at("," + seven[i]); } return t; }],
  ['7 heap + 7 heap', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(seven[i] + sevenB[i]); } return t; }],
  ['7 heap + 7 heap, length only', () => { let t = 0; for (let i = 0; i < N; i++) { t += (seven[i] + sevenB[i]).length; } return t; }],
  ['12 heap + 12 heap', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(twelve[i] + twelveB[i]); } return t; }],
  ['5 to 7 heap + 3 inline', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(names[i] + three[i]); } return t; }],
  ['30 heap + 30 heap', () => { let t = 0; for (let i = 0; i < N; i++) { t += at(thirty[i] + thirtyB[i]); } return t; }],
  ['7 heap + 7 heap, kept', () => { let t = 0; for (let i = 0; i < N; i++) { kept[i] = seven[i] + sevenB[i]; t += at(kept[i]); } return t; }],
  ['object, two numbers', () => { let t = 0; for (let i = 0; i < N; i++) { const o = { a: i, b: t }; pair[i & 7] = o; t += o.a; } return t; }],
  ['line.charCodeAt(i)', () => { let t = 0; for (let i = 0; i < N; i++) { t += line.charCodeAt(i); } return t; }],
  ['line[i].charCodeAt(0)', () => { let t = 0; for (let i = 0; i < N; i++) { t += line[i].charCodeAt(0); } return t; }],
  ['line[i] === "e"', () => { let t = 0; for (let i = 0; i < N; i++) { if (line[i] === "e") t++; } return t; }],
  ['=== same object, 7', () => { let t = 0; for (let i = 0; i < N; i++) { if (seven[i] === sevenSame[i]) t++; } return t; }],
  ['=== equal text, 7', () => { let t = 0; for (let i = 0; i < N; i++) { if (seven[i] === sevenCopy[i]) t++; } return t; }],
  ['=== other text, 7', () => { let t = 0; for (let i = 0; i < N; i++) { if (seven[i] === sevenB[i]) t++; } return t; }],
  ['=== other length', () => { let t = 0; for (let i = 0; i < N; i++) { if (seven[i] === twelve[i]) t++; } return t; }],
  ['=== equal text, 30', () => { let t = 0; for (let i = 0; i < N; i++) { if (thirty[i] === thirtyCopy[i]) t++; } return t; }],
  ['append: s += line[i]', () => { let s = ""; for (let i = 0; i < N; i++) s += line[i]; return at(s); }],
  ['append: s += one character', () => { let s = ""; for (let i = 0; i < N; i++) s += chars[i]; return at(s); }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let best = 1e9; const end = performance.now() + 200;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 5; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 5 * 1e6 / N); }
  console.log(name.padEnd(44) + best.toFixed(2));
}
if (sink === 0.5) console.log(sink);
