// A method of a Proxy called with a spread keeps the Proxy as its `this`: the
// method's own reads and writes go through the traps.
const show = (label: string, ...values: any[]): void => console.log(label, JSON.stringify(values));
const traps: string[] = [];
const proxied: any = new Proxy([1], {
  get: (t, k, r) => (traps.push(`get ${String(k)}`), Reflect.get(t, k, r)),
  set: (t, k, v) => (traps.push(`set ${String(k)}=${v}`), Reflect.set(t, k, v)),
});
const more = [7, 8];
show("array", proxied.push(...more), proxied["push"](...more), proxied.slice(...[1, 3]), proxied.length);
console.log(traps.join());
const plain: any = new Proxy({ base: 10, add(...n: number[]): number { return n.reduce((s, v) => s + v, this.base); } }, {});
show("no trap", plain.add(...more), plain.add(1, ...more, 2));
const answered: any = new Proxy({}, { get: (_t, k) => function (this: any, ...n: any[]) { return [String(k), this === answered, n]; } });
show("answered by the trap", answered.any(...more), answered["key"](...more, 9));
// The member is read before the arguments are evaluated.
const order: string[] = [];
const lazy: any = new Proxy({}, { get: (_t, k) => (order.push(`get ${String(k)}`), (...n: any[]) => n.length) });
const list = (): number[] => (order.push("arguments"), more);
show("order", lazy.m(...list()), order);
const missing: any = new Proxy({}, {});
try {
  missing.gone(...more);
} catch (e) {
  console.log((e as Error).name);
}
export {};
