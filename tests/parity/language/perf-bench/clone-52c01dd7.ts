// perry-test: run-timeout=100
const keys = (o: any): string => Reflect.ownKeys(o).filter((k) => !["stack", "message"].includes(String(k))).map(String).join();
for (const [kind, make] of [["Object", () => ({})], ["Error", () => new Error("e")], ["Date", () => new Date(0)], ["Map", () => new Map()], ["Array", () => []]] as [string, () => any][]) {
  const o = make(); o.b = 1; o[5] = 2; o[1] = 3; o[Symbol("tag")] = 4;
  console.log(kind + " | structuredClone | " + keys(structuredClone(o)));
}
const e: any = new Error("m", { cause: 1 }); e.b = 1; e[1] = 2;
console.log(Reflect.ownKeys(e).join());
