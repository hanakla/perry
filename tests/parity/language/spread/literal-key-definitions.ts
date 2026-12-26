// The keys around a spread are defined, never assigned: no setter runs and no read-only property refuses.
const show = (label: string, o: any) => {
  const at = Object.entries(Object.getOwnPropertyDescriptors(o)).map(([k, d]: [string, any]) =>
    k + ":" + ["writable", "enumerable", "configurable", "get", "set"].map((f) => (d[f] ? 1 : 0)).join(""));
  console.log(label, JSON.stringify(o), at.join(" "), Object.getPrototypeOf(o) === Object.prototype);
};
class Point { x: number; y: number; constructor(i: number) { this.x = i; this.y = 1; } }
const plain = () => ({ a: 1, b: 2 });
const table = () => { const o: any = {}; for (const k of ["a", "b"]) o[k] = k; return o; };
const hidden = () => Object.defineProperty({ a: 1, b: 2 } as any, "h", { value: 3, enumerable: false });
const sources: [string, () => any][] = [
  ["plain", plain], ["table", table], ["class", () => new Point(3)], ["frozen", () => Object.freeze(plain())],
  ["hidden", hidden], ["null prototype", () => Object.assign(Object.create(null), plain())], ["empty", () => ({})],
];
const protoKey = "__proto__";

for (let round = 0; round < 3; round++) {
  for (const [name, make] of sources) {
    const s = make();
    show(name + " after", { ...s, z: round, a: "a" + round, z2: null });
    show(name + " getter before the spread", { get a() { return 1; }, ...s });
    show(name + " getter then key", { get a() { return 1; }, ...s, a: 2 });
    show(name + " accessor pair then key", { ...s, get g() { return 1; }, set g(v) { console.log("set", v); }, g: 5 } as any);
    show(name + " key then getter", { ...s, a: 2, get a() { return 7; } } as any);
    show(name + " computed __proto__", { ...s, [protoKey]: { round } });
    show(name + " between", { z: 0, ...s, y: round, ...make(), z: 1 } as any);
  }
}

// Object.prototype may refuse the setter; the literals print the same with it and without it.
try {
  Object.defineProperty(Object.prototype, "trapped", { set(v) { console.log("setter ran", v); }, configurable: true });
} catch {}
for (const [name, make] of sources) {
  const o: any = { ...make(), trapped: 1, z: 2 };
  console.log(name, Object.hasOwn(o, "trapped"), o.trapped, Object.keys(o).join());
}
try { delete (Object.prototype as any).trapped; } catch {}

let total = 0;
for (let i = 0; i < 3000; i++) {
  const o: any = { ...(i % 2 ? table() : new Point(i)), k0: i, k1: [i], k2: "s" + i, k3: { i }, k4: i, k5: i, k6: i, k7: i };
  total += o.k1[0] + o.k3.i + o.k2.length + Object.keys(o).length;
}
console.log(total);
