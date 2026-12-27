// The same spreads copy ordinary objects first, and then values that are no ordinary objects: native
// handles, whose value is an id and no address, proxies, primitives and objects of other kinds.
const copies = (o: any): any[] => [{ ...o }, { first: 1, ...o }, { ...o, last: 2 }, { first: 1, ...o, last: { o: 3 } }, { ...{ x: 0 }, ...o, last: 2 }];
// Node's own symbols on its objects are left out.
const symbol = Symbol("s");
const ownKeys = (o: any): (string | symbol)[] => Reflect.ownKeys(o).filter((key) => typeof key === "string" || key === symbol);
const show = (label: string, o: any): void => {
  console.log(label, copies(o).map((copy) => ownKeys(copy).map((key) => `${String(key)}:${typeof copy[key] === "object" ? "object" : String(copy[key])}`).join()).join(" | "));
};
const plain = { a: 1, b: "two", c: { d: 3 } };
const named = <T extends object>(o: T): T => Object.assign(o, { extra: 1, other: "two", [symbol]: 3 });
const makers: [string, () => any][] = [
  ["Blob", () => new Blob(["x"])], ["File", () => new File(["x"], "a.txt")], ["FormData", () => new FormData()],
  ["Request", () => new Request("http://a.b/")], ["Response", () => new Response("x")], ["Headers", () => new Headers()],
  ["Map", () => new Map([[1, 2]])], ["Date", () => new Date(0)], ["RegExp", () => /x/g], ["function", () => function () {}],
  ["array", () => [1, , 3]], ["bytes", () => new Uint8Array([7, 8])], ["boxed string", () => new String("hi")],
];
for (let round = 0; round < 3; round++) {
  for (let i = 0; i < 200; i++) copies({ a: i, b: "two", c: plain.c });
  show("plain", plain);
  for (const [name, make] of makers) { show(name, make()); show(name + " with keys", named(make())); }
  const log: string[] = [];
  const traps: ProxyHandler<any> = {
    ownKeys(t) { log.push("ownKeys"); return Reflect.ownKeys(t); },
    getOwnPropertyDescriptor(t, k) { log.push("descriptor " + String(k)); return Reflect.getOwnPropertyDescriptor(t, k); },
    get(t, k, r) { log.push("get " + String(k)); return Reflect.get(t, k, r); },
  };
  show("proxy", new Proxy({ ...plain }, traps));
  console.log(log.length, log.slice(0, 7).join());
  show("proxy of a handle", new Proxy(named(new Headers()), {}));
  for (const value of [null, undefined, 5, -0, NaN, 1.5e300, true, "text", "s", Symbol("x"), 10n]) show(typeof value + " " + String(value), value);
}
