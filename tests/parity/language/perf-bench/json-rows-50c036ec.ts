// perry-test: run-timeout=100
// The JSON rows of appends.ts with one property changed at a time, and texts that stay alive.
import { readFileSync } from "node:fs";
const N = 1000; let sink = 0;
const fill = <T>(make: (i: number) => T): T[] => Array.from({ length: N }, (_, i) => make(i));
type Row = { id: number; name: string; note: string | null };
const rows: Row[] = JSON.parse(JSON.stringify(fill((i) => ({ id: i, name: "user-" + i, note: i % 5 ? "note " + i : null }))));
const at = (s: string): number => s.charCodeAt(s.length >> 1);
const seven = fill((i) => ("abcdefg" + (1000 + i)).slice(-7)), sevenB = fill((i) => ("gfedcba" + (1000 + i * 7 % 1000)).slice(-7));
const kept: string[] = fill(() => ""), numbers: number[] = fill((i) => i), eight: string[] = seven.slice(0, 8);
const cases: [string, () => number][] = [
  ["rows, 1000 in one text", () => { let s = "["; for (const r of rows) s += `{"id":${r.id},"name":"${r.name}","note":${r.note === null ? "null" : `"${r.note}"`}},`; return at(s + "]"); }],
  ["rows, 20 in one text", () => { let s = "[", t = 0, k = 0; for (const r of rows) { s += `{"id":${r.id},"name":"${r.name}","note":${r.note === null ? "null" : `"${r.note}"`}},`; if (++k % 20 === 0) { t += at(s); s = "["; } } return t; }],
  ["rows, 200 in one text", () => { let s = "[", t = 0, k = 0; for (const r of rows) { s += `{"id":${r.id},"name":"${r.name}","note":${r.note === null ? "null" : `"${r.note}"`}},`; if (++k % 200 === 0) { t += at(s); s = "["; } } return t; }],
  ["rows, one text each", () => { let t = 0; for (const r of rows) t += at(`{"id":${r.id},"name":"${r.name}","note":${r.note === null ? "null" : `"${r.note}"`}},`); return t; }],
  ["rows, no inner template, 1000", () => { let s = "["; for (const r of rows) s += `{"id":${r.id},"name":"${r.name}","note":${r.note === null ? "null" : r.note}},`; return at(s + "]"); }],
  ["rows, no inner template, 20", () => { let s = "[", t = 0, k = 0; for (const r of rows) { s += `{"id":${r.id},"name":"${r.name}","note":${r.note === null ? "null" : r.note}},`; if (++k % 20 === 0) { t += at(s); s = "["; } } return t; }],
  ["rows, no condition, 1000", () => { let s = "["; for (const r of rows) s += `{"id":${r.id},"name":"${r.name}","note":${r.name}},`; return at(s + "]"); }],
  ["rows, no condition, 20", () => { let s = "[", t = 0, k = 0; for (const r of rows) { s += `{"id":${r.id},"name":"${r.name}","note":${r.name}},`; if (++k % 20 === 0) { t += at(s); s = "["; } } return t; }],
  ["row, first in a variable, 1000", () => { let s = "["; for (const r of rows) { const line: string = `{"id":${r.id},"name":"${r.name}","note":${r.note === null ? "null" : `"${r.note}"`}},`; s += line; } return at(s + "]"); }],
  ["the inner template alone", () => { let t = 0; for (const r of rows) t += at(r.note === null ? "null" : `"${r.note}"`); return t; }],
  ["keep: store a number", () => { for (let i = 0; i < N; i++) numbers[i] = i + sink; return numbers[5]; }],
  ["keep: store an old string", () => { for (let i = 0; i < N; i++) kept[i] = seven[i]; return kept.length; }],
  ["keep: store a short result", () => { for (let i = 0; i < N; i++) kept[i] = "k" + i; return kept.length; }],
  ["keep: store a new string", () => { for (let i = 0; i < N; i++) kept[i] = seven[i] + sevenB[i]; return kept.length; }],
  ["keep: the same, in 8 places", () => { for (let i = 0; i < N; i++) eight[i & 7] = seven[i] + sevenB[i]; return eight.length; }],
  ["keep: the same, not stored", () => { let t = 0; for (let i = 0; i < N; i++) t += (seven[i] + sevenB[i]).length; return t; }],
  ["keep: a new array of old strings", () => { const a: string[] = []; for (let i = 0; i < N; i++) a.push(seven[i]); return a.length; }],
  ["keep: a new array of new strings", () => { const a: string[] = []; for (let i = 0; i < N; i++) a.push(seven[i] + sevenB[i]); return a.length; }],
  ["keep: a new Map of new strings", () => { const m = new Map<number, string>(); for (let i = 0; i < N; i++) m.set(i, seven[i] + sevenB[i]); return m.size; }],
  ["keep: a new Map of old strings", () => { const m = new Map<number, string>(); for (let i = 0; i < N; i++) m.set(i, seven[i]); return m.size; }],
];
const faults = (): number => { const f = readFileSync("/proc/self/stat", "utf8").split(") ")[1].split(" "); return Number(f[7]); };
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f() & 1;
  let best = 1e9, runs = 0; const before = faults(), end = performance.now() + 300;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 5; r++) sink += f() & 1; best = Math.min(best, (performance.now() - t) / 5 * 1e6 / N); runs += 5; }
  console.log(name.padEnd(44) + best.toFixed(2));
  console.log((name + " | page faults for each pass").padEnd(72) + ((faults() - before) / runs).toFixed(2));
}
if (sink === 0.5) console.log(sink);
