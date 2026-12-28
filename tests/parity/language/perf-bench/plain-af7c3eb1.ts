// perry-test: run-timeout=100
// No literal of this program gets a key after its birth, and no class names these keys.
const N = 1000;
let keep: any, sink = 0;
const from = (f: (i: number) => any) => Array.from({ length: N }, (_, i) => f(i));
const row = (s: any[], f: (o: any, i: number) => any) => () => { for (let i = 0; i < N; i++) keep = f(s[i], i); };
const s2 = from((i) => ({ x: i, y: 1 }));
const s8 = from((i) => ({ x: i, b: 1, c: 2, d: 3, e: 4, f: 5, g: 6, h: 7 }));
const room = from((i) => ({ ...s2[i], x: i }));
const setX = (t: any, i: number) => { t.x = i; return t; };
const setZ = (t: any, i: number) => { t.z = i; return t; };
const setZW = (t: any, i: number) => { t.z = i; t.w = i; return t; };
const rows: Record<string, () => void> = {
  "loop alone": row(s2, (o) => o),
  "{...s}": row(s2, (o) => ({ ...o })),
  "{...s, x}": row(s2, (o, i) => ({ ...o, x: i })),
  "{...s, x, y}": row(s2, (o, i) => ({ ...o, x: i, y: i })),
  "{...s, z}": row(s2, (o, i) => ({ ...o, z: i })),
  "{...s, z, w}": row(s2, (o, i) => ({ ...o, z: i, w: i })),
  "{...s, z, w, v, u}": row(s2, (o, i) => ({ ...o, z: i, w: i, v: i, u: i })),
  "{...room}": row(room, (o) => ({ ...o })),
  "{...room, x}": row(room, (o, i) => ({ ...o, x: i })),
  "{...room, z}": row(room, (o, i) => ({ ...o, z: i })),
  "t = {...room}; t.x": row(room, (o, i) => setX({ ...o }, i)),
  "t = {...room}; t.z": row(room, (o, i) => setZ({ ...o }, i)),
  "t = {...s}; t.z; t.w": row(s2, (o, i) => setZW({ ...o }, i)),
  "{z, ...s}": row(s2, (o, i) => ({ z: i, ...o })),
  "{z, ...s} 8 keys": row(s8, (o, i) => ({ z: i, ...o })),
  "{z, w, v, u, ...s}": row(s2, (o, i) => ({ z: i, w: i, v: i, u: i, ...o })),
  "{x, y, ...s}": row(s2, (o, i) => ({ x: i, y: i, ...o })),
  "{...s, ...s}": row(s2, (o) => ({ ...o, ...o })),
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
