// perry-test: run-timeout=100
// The shapes that the removed copies were written for.
let sink = 0;
const time = (name: string, n: number, f: () => number): void => {
  for (let r = 0; r < 20; r++) sink += f();
  let best = 1e9; const end = performance.now() + 250;
  while (performance.now() < end) { const t = performance.now(); sink += f(); best = Math.min(best, (performance.now() - t) * 1e6 / n); }
  console.log(`${name}  ${best.toFixed(2)} ns`);
};
// Nine keys, two of them born with the object: the others are past its inline slots.
const late = (i: number): any => { const o: any = { a: i, b: 1 }; o.c = 2; o.d = 3; o.e = 4; o.f = 5; o.g = 6; o.h = 7; o.i = 8; return o; };
const spilled = Array.from({ length: 500 }, (_, i) => late(i));
class Wide { constructor(i: number) { const t: any = this; for (let k = 0; k < 50; k++) t["w" + k] = i + k; } }
const wide = Array.from({ length: 50 }, (_, i) => new Wide(i));
class Point { x: number; y: number; z?: number; constructor(i: number) { this.x = i; this.y = 1; if (i % 2) this.z = 2; } }
const points = Array.from({ length: 500 }, (_, i) => new Point(i));
const names = Array.from({ length: 5 }, (_, i) => "dyn" + i);
const computed = Array.from({ length: 500 }, (_, i) => { const o: any = {}; for (const n of names) o[n] = i; return o; });
const space: any = {}; for (let i = 0; i < 34; i++) Object.defineProperty(space, "e" + i, { get: () => i, enumerable: true });
const ends = { p: 1, q: 2 };
time("nine keys, two inline", 500, () => { let t = 0; for (const o of spilled) t += ({ ...o } as any).i; return t; });
time("nine keys, two inline, a key after", 500, () => { let t = 0; for (const o of spilled) t += ({ ...o, z: 1 } as any).i; return t; });
time("fifty keys of a class instance", 50, () => { let t = 0; for (const o of wide) t += ({ ...o } as any).w49; return t; });
time("class instance, an optional key", 500, () => { let t = 0; for (const o of points) t += ({ ...o } as any).x; return t; });
time("five computed keys", 500, () => { let t = 0; for (const o of computed) t += ({ ...o } as any).dyn4; return t; });
time("34 getters, two keys after", 20, () => { let t = 0; for (let i = 0; i < 20; i++) t += ({ ...space, m: i, n: 1 } as any).e33; return t; });
time("a literal, then a source", 500, () => { let t = 0; for (let i = 0; i < 500; i++) t += ({ a: i, ...ends } as any).q; return t; });
time("a loop that spreads itself", 1000, () => { let st: any = { a: 1, b: 2, c: 3, d: 4 }; for (let i = 0; i < 1000; i++) st = { ...st, step: i, last: 1 }; return st.step; });
if (sink === 0.5) console.log(sink);
