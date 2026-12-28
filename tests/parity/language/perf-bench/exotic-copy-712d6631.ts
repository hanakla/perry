// perry-test: run-timeout=100
// What a copy of a built-in object takes: a string key, a symbol key, getters in key order, and a key a getter deletes.
const out: string[] = [];
const show = (o: any): string => Reflect.ownKeys(o).map((k) => String(k) + "=" + String(o[k])).join();
const kinds: [string, () => any][] = [
  ["Date", () => new Date(0)], ["RegExp", () => /x/g], ["Error", () => new Error("e")],
  ["Map", () => new Map()], ["Set", () => new Set()], ["Promise", () => Promise.resolve(1)], ["object", () => ({})],
];
const forms: [string, (o: any) => any][] = [
  ["leading", (o) => ({ ...o })],
  ["after a key", (o) => ({ head: 1, ...o })],
  ["assign", (o) => Object.assign({}, o)],
  ["rest", (o) => { const { zz, ...rest } = o; return rest; }],
];
for (const [kind, make] of kinds) {
  for (const [form, copy] of forms) {
    const data = make();
    data.b = 1; data[Symbol("tag")] = 2; data[5] = 3;
    out.push([kind, form, "data", show(copy(data))].join(" | "));
    const log: string[] = [];
    const getters = make();
    for (const k of ["b", "5", "1", Symbol("s")] as any[]) Object.defineProperty(getters, k, { enumerable: true, configurable: true, get() { log.push(String(k)); return 0; } });
    copy(getters);
    out.push([kind, form, "getters", log.join()].join(" | "));
    const deleting = make();
    Object.defineProperty(deleting, "a", { enumerable: true, configurable: true, get() { delete this.b; return 0; } });
    Object.defineProperty(deleting, "b", { enumerable: true, configurable: true, get() { return 1; } });
    out.push([kind, form, "deleting", show(copy(deleting))].join(" | "));
  }
}
for (const line of out) console.log(line);
