// perry-test: run-timeout=100
// A key added by its name to an object that computed keys built, and to the copies that take the same form.
const N = 1000;
let keep: any, sink = 0;
const from = (f: (i: number) => any) => Array.from({ length: N }, (_, i) => f(i));
const row = (s: any[], f: (o: any, i: number) => any) => () => { for (let i = 0; i < N; i++) keep = f(s[i], i); };
class C2 { x: number; y: number; constructor(i: number) { this.x = i; this.y = 1; } }
class C8 { x: number; b = 1; c = 2; d = 3; e = 4; f = 5; g = 6; h = 7; constructor(i: number) { this.x = i; } }
const keys = ["m", "n"], more = ["zz", "zz"];
const fill = (i: number) => { const o: any = {}; o[keys[0]] = i; o[keys[1]] = i; return o; };
const lateKey = (i: number) => { const o: any = { p: i, q: 1 }; if (i < 0) o.late = 1; return o; };
const dyn = from(fill), c2 = from((i) => new C2(i)), c8 = from((i) => new C8(i)), late = from(lateKey), lit = from((i) => ({ r: i, s: 1 }));
const z1 = (o: any, i: number) => { o.z = i; return o; };
const z4 = (o: any, i: number) => { o.z = i; o.w = "s"; o.v = keys; o.longerName = i; return o; };
const over = (o: any, i: number) => { o.m = i; return o; };
const k1 = (o: any, i: number) => { o[more[i & 1]] = i; return o; };
const rows: Record<string, () => void> = {
  "o = {}; o[k]; o[k]": row(dyn, (_, i) => fill(i)),
  "o[k] twice; o.z": row(dyn, (_, i) => z1(fill(i), i)),
  "o[k] twice; 4 names": row(dyn, (_, i) => z4(fill(i), i)),
  "o[k] three times": row(dyn, (_, i) => k1(fill(i), i)),
  "o[k] twice; o.m again": row(dyn, (_, i) => over(fill(i), i)),
  "{...o[k]=v}": row(dyn, (o) => ({ ...o })),
  "t = {...o[k]=v}; t.z": row(dyn, (o, i) => z1({ ...o }, i)),
  "t = {...o[k]=v}; 4 names": row(dyn, (o, i) => z4({ ...o }, i)),
  "t = {...o[k]=v}; t[k]": row(dyn, (o, i) => k1({ ...o }, i)),
  "{...o[k]=v, z}": row(dyn, (o, i) => ({ ...o, z: i })),
  "{...class 2 keys}": row(c2, (o) => ({ ...o })),
  "t = {...class 2 keys}; t.z": row(c2, (o, i) => z1({ ...o }, i)),
  "{...class 2 keys, z}": row(c2, (o, i) => ({ ...o, z: i })),
  "{...class 2 keys, z, w}": row(c2, (o, i) => ({ ...o, z: i, w: i })),
  "t = {...class 8 keys}; t.z": row(c8, (o, i) => z1({ ...o }, i)),
  "{...class 8 keys, z}": row(c8, (o, i) => ({ ...o, z: i })),
  "{...late key literal, z}": row(late, (o, i) => ({ ...o, z: i })),
  "plain: {...s, z}": row(lit, (o, i) => ({ ...o, z: i })),
  "plain: t = {...s}; t.z": row(lit, (o, i) => z1({ ...o }, i)),
};
for (const name in rows) {
  const f = rows[name];
  for (let r = 0; r < 100; r++) f();
  let best = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) f(); best = Math.min(best, (performance.now() - t) * 1e6 / (10 * N)); }
  sink += Object.keys(keep).length;
  console.log(name.padEnd(30) + " " + best.toFixed(2) + " ns");
}
if (sink < 0) console.log(sink);
