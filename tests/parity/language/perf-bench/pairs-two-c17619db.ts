// perry-test: run-timeout=100
// A concatenation of two operands, what uses it, and the shapes that the site table and the memo were made for.
const N = 1000; let sink = 0;
const fill = <T>(make: (i: number) => T): T[] => Array.from({ length: N }, (_, i) => make(i));
type Row = { id: number; name: string; big: number; half: number };
const rows: Row[] = JSON.parse(JSON.stringify(fill((i) => ({ id: i, name: "user-" + i, big: 1000000 + i * 37, half: i + 0.5 }))));
const built = rows.map((r) => ("user-" + r.id)), short = fill((i) => "ab" + (i % 9)), names = fill((i) => "name" + (i * 7919 % 1000)), anys: any[] = fill((i) => (i % 2 ? i : "t" + i));
const flags: any[] = fill((i) => i % 3 === 0), nums = fill((i) => i * 7);
const stems = fill((i) => "abcdefg" + (i % 8)), tails = fill((i) => "x" + (10 + i % 7)), changing = fill((i) => "x" + (100 + i));
const at = (s: string): number => s.charCodeAt(s.length >> 1);
const fields: Record<string, number> = {}; for (let j = 0; j < 20; j++) fields["field_" + j] = j;
const map = new Map<string, number>(rows.map((r) => ["k" + r.id, r.id]));
const cases: [string, () => number][] = [
  ['"user-" + id', () => { let t = 0; for (const r of rows) t += at("user-" + r.id); return t; }],
  ['name === built', () => { let t = 0; for (let i = 0; i < N; i++) if (rows[i].name === built[i]) t++; return t; }],
  ['"user-" + id === name', () => { let t = 0; for (const r of rows) if ("user-" + r.id === r.name) t++; return t; }],
  ['"k" + id', () => { let t = 0; for (const r of rows) t += at("k" + r.id); return t; }],
  ['"k" + i', () => { let t = 0; for (let i = 0; i < N; i++) t += at("k" + i); return t; }],
  ['"key-" + i', () => { let t = 0; for (let i = 0; i < N; i++) t += at("key-" + i); return t; }],
  ['"id" + 7 digits', () => { let t = 0; for (const r of rows) t += at("id" + r.big); return t; }],
  ['"v=" + fraction', () => { let t = 0; for (const r of rows) t += at("v=" + r.half); return t; }],
  ['id + "px"', () => { let t = 0; for (const r of rows) t += at(r.id + "px"); return t; }],
  ['7 digits + "px"', () => { let t = 0; for (const r of rows) t += at(r.big + "px"); return t; }],
  ['"0" + short', () => { let t = 0; for (let i = 0; i < N; i++) t += at("0" + short[i]); return t; }],
  ['"0" + s until 6', () => { let t = 0; for (let i = 0; i < N; i++) { let s = "" + nums[i]; while (s.length < 6) s = "0" + s; t += at(s); } return t; }],
  ['"" + n', () => { let t = 0; for (let i = 0; i < N; i++) t += at("" + nums[i]); return t; }],
  ['name + ","', () => { let t = 0; for (let i = 0; i < N; i++) t += at(names[i] + ","); return t; }],
  ['name + name', () => { let t = 0; for (let i = 0; i < N; i++) t += at(names[i] + short[i]); return t; }],
  ['"x" + any', () => { let t = 0; for (let i = 0; i < N; i++) t += at("x" + anys[i]); return t; }],
  ['any + any', () => { let t = 0; for (let i = 0; i < N; i++) t += at("" + (anys[i] + "-" as any)); return t; }],
  ['"is " + boolean', () => { let t = 0; for (let i = 0; i < N; i++) t += at("is " + flags[i]); return t; }],
  ['object["field_" + j], j < 20', () => { let t = 0; for (let i = 0; i < N / 20; i++) for (let j = 0; j < 20; j++) t += fields["field_" + j]; return t; }],
  ['"field_" + j, j < 20', () => { let t = 0; for (let i = 0; i < N / 20; i++) for (let j = 0; j < 20; j++) t += at("field_" + j); return t; }],
  ['"field_" + i % 32', () => { let t = 0; for (let i = 0; i < N; i++) t += at("field_" + (i % 32)); return t; }],
  ['stem + tail, 56 results', () => { let t = 0; for (let i = 0; i < N; i++) t += at(stems[i] + tails[i]); return t; }],
  ['stem + tail, 1000 results', () => { let t = 0; for (let i = 0; i < N; i++) t += at(stems[i] + changing[i]); return t; }],
  ['object[stem + tail], 56 keys', () => { const o: Record<string, number> = {}; let t = 0; for (let i = 0; i < N; i++) o[stems[i] + tails[i]] = i; for (let i = 0; i < N; i++) t += o[stems[i] + tails[i]]; return t; }],
  ['map.get("k" + id)', () => { let t = 0; for (const r of rows) t += map.get("k" + r.id)!; return t; }],
  ['object["k" + id] = id', () => { const o: Record<string, number> = {}; for (const r of rows) o["k" + r.id] = r.id; return o["k5"]; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let best = 1e9; const end = performance.now() + 200;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 5; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 5 * 1e6 / N); }
  console.log(name.padEnd(40) + best.toFixed(2));
}
if (sink === 0.5) console.log(sink);
