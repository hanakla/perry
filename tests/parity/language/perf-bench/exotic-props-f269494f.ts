// perry-test: run-timeout=100
// The programs of the change that gave the loop to a Date, a Map, a Set, a Promise and a Temporal value.
const date: any = new Date(0); date.a = 1; date.b = 2;
Object.defineProperty(date, "hidden", { value: 3, enumerable: false });
console.log(JSON.stringify({ ...date }), JSON.stringify(Object.assign({}, date)), JSON.stringify({ z: 0, ...date }));
const { a, ...rest } = date; console.log(a, JSON.stringify(rest));
for (const make of [() => new Date(0), () => new Map(), () => new Set(), () => Promise.resolve(), () => new Error("e"), () => (globalThis as any).Temporal?.PlainDate.from("2026-01-02")] as (() => any)[]) {
  const o = make(); if (!o) continue;
  o.first = 1; Object.defineProperty(o, "g", { enumerable: true, get() { delete this.later; return 2; }, configurable: true }); o.later = 3;
  console.log(JSON.stringify({ ...o }));
  const p = make(); p.x = 1; console.log(JSON.stringify(Object.assign({ x: 0 }, p)), JSON.stringify({ ...p, x: 2 }));
}
