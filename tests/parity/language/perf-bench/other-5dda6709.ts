// perry-test: run-timeout=100
// Sources whose copy is not born on their own layout.
const N = 1000;
let keep: any, sink = 0;
const from = (f: (i: number) => any) => Array.from({ length: N }, (_, i) => f(i));
const row = (s: any[], f: (o: any, i: number) => any) => () => { for (let i = 0; i < N; i++) keep = f(s[i], i); };
class C { x: number; y: number; constructor(i: number) { this.x = i; this.y = 1; } }
const make = (i: number) => { const o: any = { p: i, q: 1 }; if (i < 0) o.late = 1; return o; };
const table = (i: number) => { const o: any = {}; for (const k of ["m", "n"]) o[k] = i; return o; };
const late = from(make), inst = from((i) => new C(i)), dyn = from(table);
const setZ = (t: any, i: number) => { t.z = i; return t; };
const setK = (t: any, k: string, i: number) => { t[k] = i; return t; };
const key = ["z", "z"];
const forms = (n: string, s: any[]): [string, () => void][] => [
  [`{...${n}}`, row(s, (o) => ({ ...o }))],
  [`{...${n}, z}`, row(s, (o, i) => ({ ...o, z: i }))],
  [`{...${n}, z, w}`, row(s, (o, i) => ({ ...o, z: i, w: i }))],
  [`{z, ...${n}}`, row(s, (o, i) => ({ z: i, ...o }))],
  [`t = {...${n}}; t.z`, row(s, (o, i) => setZ({ ...o }, i))],
  [`t = {...${n}}; t[k]`, row(s, (o, i) => setK({ ...o }, key[i & 1], i))],
];
const rows: Record<string, () => void> = Object.fromEntries([...forms("late", late), ...forms("class", inst), ...forms("o[k]=v", dyn)]);
for (const name in rows) {
  const f = rows[name];
  for (let r = 0; r < 100; r++) f();
  let best = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) f(); best = Math.min(best, (performance.now() - t) * 1e6 / (10 * N)); }
  sink += Object.keys(keep).length;
  console.log(name.padEnd(30) + " " + best.toFixed(2) + " ns");
}
if (sink < 0) console.log(sink);
