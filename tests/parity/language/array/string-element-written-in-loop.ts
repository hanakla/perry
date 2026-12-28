// A loop over a `string[]` made from string literals, whose elements change while it
// runs: each step reads the value that the array holds then.
const item: any = { valueOf: () => "v", toString: () => "text", length: "long" };
const out: string[] = [];
function use(x: string): void {
  const map = new Map<string, number>([["a", 1], ["b", 2]]); const table: any = { a: 1, b: 2, text: 3, undefined: 4 };
  let line = typeof x + " " + ("[" + x + "]") + " " + (x === "b") + " " + map.get(x) + " " + table[x];
  try { line += " " + x.length + " " + x.charCodeAt(0); } catch (e) { line += " " + (e as Error).name; }
  out.push(line);
}
type Write = (list: any[], step: number) => void;
const writes: [string, Write][] = [
  ["store", (list) => { list[2] = item; }], ["number", (list) => { list[2] = 5; }], ["undefined", (list) => { list[2] = undefined; }],
  ["delete", (list) => { delete list[2]; }], ["shorter", (list) => { list.length = 2; }], ["longer", (list, step) => { if (step === 0) list.length = 5; }],
  ["push", (list, step) => { if (step < 2) list.push(item); }], ["shift", (list) => { list.shift(); }], ["fill", (list) => { list.fill(item, 1); }],
];
for (const [name, write] of writes) {
  out.push(name);
  const a: string[] = ["a", "b", "c"]; let step = 0;
  for (const x of a) { use(x); write(a, step++); }
  const b: string[] = ["a", "b", "c"];
  for (let i = 0; i < b.length; i++) { const x: string = b[i]; use(x); write(b, i); }
}
function direct(at: number): void {
  const stored: string[] = ["a", "b", "c"]; for (const x of stored) { use(x); (stored as any[])[at] = item; }
  const pushed: string[] = ["a"]; for (const x of pushed) { use(x); if (pushed.length < 4) pushed.push("n" + pushed.length); }
  const mixed: string[] = ["a"]; for (const x of mixed) { use(x); if (mixed.length < 4) (mixed as any[]).push(mixed.length === 2 ? item : "s"); }
  const cut: string[] = ["a", "b", "c"]; for (let i = 0; i < cut.length; i++) { use(cut[i]); cut.length = 2; use(cut[i + 1]); }
  const holes: string[] = ["a", , "c"] as any; for (const x of holes) use(x);
  const kept: string[] = ["a", "b"]; const late: (() => string)[] = []; for (let i = 0; i < kept.length; i++) late.push(() => kept[i]); for (const f of late) use(f());
  const masked: string[] = ["a", "b"]; for (let i = 0; i < 4; i++) use(masked[i & 1]); use(masked[at & 3]); use(masked[-at]);
  const grown: string[] = []; grown.push("a", "b"); for (const x of grown) use(x); use(grown[at]);
  var i = 0; const after: string[] = ["a"]; for (i = 0; i < after.length; i++) use(after[i]); use(after[i]);
}
direct(2);
for (const line of out) console.log(line);
