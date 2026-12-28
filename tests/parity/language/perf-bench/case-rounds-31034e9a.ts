// perry-test: run-timeout=100
// The lines of tests/parity/language/spread/copy-index-keys.ts as one number, and its complement: each
// row shows the smallest of the rounds, so both agree with Node only if every round printed the same.
const lines: string[] = [];
const report = console.log.bind(console);
console.log = (...parts: any[]) => { lines.push(parts.map(String).join(" ")); };
// The index keys a spread or Object.assign copies are stored in ascending order beside whatever the
// target already holds, and an assigned one still reaches a setter or a read-only property.
const show = (label: string, o: any): void =>
  console.log(label, Reflect.ownKeys(o).map((k) => String(k) + "=" + String(o[k])).join(" "));
const bytes = new Uint8Array([1, 2, 3]);
const halves = new Float64Array([0.5, 1.5]);

show("two sources", { ...bytes, ...halves });
show("array and view", { z: 0, ...["a", "b", "c", "d"], ...halves, 9: "nine" });
show("onto an index", { 1: "one", ...bytes, 0: "zero" } as any);
show("string", { ...("abc" as any), ...halves });
show("rest", (({ 1: _one, ...rest }: any) => rest)(bytes));

const holes: any[] = [];
holes[2] = "two";
holes[5000] = "far";
show("holes", { ...holes });
show("holes, assign", Object.assign({}, holes));
console.log(Object.keys({ ...new Array(100000) }).length);

const inherits = (o: any): any => Object.setPrototypeOf({ own: 1 }, o);
const setter = { set 1(v: any) { console.log("set 1", v); } };
for (const source of [bytes, ["x", "y", "z"], "pq"] as any[]) {
  show("null chain", Object.assign(Object.create(null), source));
  show("plain chain", Object.assign(Object.create({ 0: "inherited" }), source));
  show("setter, create", Object.assign(Object.create(setter), source));
  show("setter, set chain", Object.assign(inherits(setter), source));
  show("setter, spread", { __proto__: setter, ...source } as any);
}

const readOnly = Object.defineProperty({}, 1, { value: "fixed" });
for (const target of [readOnly, Object.create(readOnly), Object.freeze({}), Object.preventExtensions({ 0: 0 })]) {
  try {
    Object.assign(target, bytes);
    console.log("no error");
  } catch (e: any) {
    console.log(e.constructor.name, Object.keys(target).join());
  }
}

// A setter that changes the source array: later indices are read when their turn comes.
const list: any[] = [1, 2, 3, 4];
const cuts: any = { set 0(_v: any) { list.length = 2; list[1] = "changed"; } };
Object.assign(cuts, list);
console.log(Object.keys(cuts).join(), cuts[1]);

Object.assign(process.env, ["zero", "one"]);
console.log(process.env[0], process.env["1"]);

console.log = report;
let hash = 0;
for (const c of lines.join("\n")) hash = (hash * 31 + c.charCodeAt(0)) % 1000000007;
console.log(`copy-index-keys, ${lines.length} lines  ${hash} ns`);
console.log(`copy-index-keys, complement  ${1000000007 - hash} ns`);
