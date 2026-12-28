// perry-test: run-timeout=100
// Sources of many layouts, wide sources, sources with absent keys, and copies in a reduce.
const N = 1000;
let keep: any, sink = 0;
const from = (f: (i: number) => any) => Array.from({ length: N }, (_, i) => f(i));
const row = (s: any[], f: (o: any, i: number) => any) => () => { for (let i = 0; i < N; i++) keep = f(s[i], i); };
const kind = (kinds: number) => (i: number) => {
  switch (i % kinds) {
    case 0: return { a: i }; case 1: return { a: i, b: 1 }; case 2: return { a: i, c: 1 }; case 3: return { a: i, d: 1 };
    case 4: return { a: i, e: 1 }; case 5: return { a: i, f: 1 }; case 6: return { a: i, g: 1 }; case 7: return { a: i, h: 1 };
    case 8: return { a: i, j: 1 }; case 9: return { a: i, k: 1 }; case 10: return { a: i, l: 1 }; default: return { a: i, m: 1 };
  }
};
const prefixed = (o: any, i: number) => {
  switch (i % 12) {
    case 0: return { p: i, ...o }; case 1: return { p: i, q: 1, ...o }; case 2: return { p: i, r: 1, ...o }; case 3: return { p: i, s: 1, ...o };
    case 4: return { p: i, t: 1, ...o }; case 5: return { p: i, u: 1, ...o }; case 6: return { p: i, v: 1, ...o }; case 7: return { p: i, w: 1, ...o };
    case 8: return { p: i, x: 1, ...o }; case 9: return { p: i, y: 1, ...o }; case 10: return { p: i, z: 1, ...o }; default: return { p: i, n: 1, ...o };
  }
};
const s4 = from(kind(4)), s12 = from(kind(12));
const s2 = from((i) => ({ a: i, b: 1 }));
const s8 = from((i) => ({ a: i, b: 1, c: 2, d: 3, e: 4, f: 5, g: 6, h: 7 }));
const s16 = from((i) => ({ a: i, b: 1, c: 2, d: 3, e: 4, f: 5, g: 6, h: 7, i: 8, j: 9, k: 10, l: 11, m: 12, n: 13, o: 14, p: 15 }));
const late8 = from((i) => { const o: any = { a: i, b: 1, c: 2, d: 3 }; o.e = 4; o.f = 5; o.g = 6; o.h = 7; return o; });
const late16 = from((i) => { const o: any = { a: i, b: 1, c: 2, d: 3, e: 4, f: 5, g: 6, h: 7 }; o.i = 8; o.j = 9; o.k = 10; o.l = 11; o.m = 12; o.n = 13; o.o = 14; o.p = 15; return o; });
const unset = from((i) => { const o: any = { a: i, b: 1, c: 2 }; if (i < 0) o.d = 3; return o; });
class C8 { a: number; b = 1; c = 2; d = 3; e = 4; f = 5; g = 6; h = 7; constructor(i: number) { this.a = i; } }
class C16 extends C8 { i = 8; j = 9; k = 10; l = 11; m = 12; n = 13; o = 14; p = 15; }
class C40 extends C16 {
  a0 = 0; a1 = 1; a2 = 2; a3 = 3; a4 = 4; a5 = 5; a6 = 6; a7 = 7; a8 = 8; a9 = 9; b0 = 0; b1 = 1;
  b2 = 2; b3 = 3; b4 = 4; b5 = 5; b6 = 6; b7 = 7; b8 = 8; b9 = 9; c0 = 0; c1 = 1; c2 = 2; c3 = 3;
}
const c8 = from((i) => new C8(i)), c16 = from((i) => new C16(i)), c40 = from((i) => new C40(i));
const spilled = from((i) => { const o: any = {}; o.a = i; o.b = 1; o.c = 2; o.d = 3; o.e = 4; o.f = 5; o.g = 6; o.h = 7; o.i = 8; o.j = 9; return o; });
const reduce = (keys: string[]) => () => { for (let r = 0; r < N; r += keys.length) keep = keys.reduce((acc: any, k, i) => ({ ...acc, [k]: i }), {}); };
const names = (n: number) => Array.from({ length: n }, (_, i) => "key" + i);
const rows: Record<string, () => void> = {
  "{...4 layouts, z}": row(s4, (o, i) => ({ ...o, z: i })),
  "{...12 layouts, z}": row(s12, (o, i) => ({ ...o, z: i })),
  "{z, ...12 layouts}": row(s12, (o, i) => ({ z: i, ...o })),
  "{12 prefixes, ...s}": row(s2, prefixed),
  "{...8 keys}": row(s8, (o) => ({ ...o })),
  "{...8 keys, z}": row(s8, (o, i) => ({ ...o, z: i })),
  "{...16 keys}": row(s16, (o) => ({ ...o })),
  "{...16 keys, z}": row(s16, (o, i) => ({ ...o, z: i })),
  "{...8 keys, 4 late}": row(late8, (o) => ({ ...o })),
  "{...16 keys, 8 late}": row(late16, (o) => ({ ...o })),
  "{...late key unset}": row(unset, (o) => ({ ...o })),
  "{...late key unset, z}": row(unset, (o, i) => ({ ...o, z: i })),
  "{...class 8 keys}": row(c8, (o) => ({ ...o })),
  "{...class 16 keys}": row(c16, (o) => ({ ...o })),
  "{...class 40 keys}": row(c40, (o) => ({ ...o })),
  "{...class 40 keys, z}": row(c40, (o, i) => ({ ...o, z: i })),
  "{...10 keys by name}": row(spilled, (o) => ({ ...o })),
  "reduce, 30 keys, per key": reduce(names(30)),
  "reduce, 300 keys, per key": reduce(names(300)),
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
