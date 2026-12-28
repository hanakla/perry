// perry-test: run-timeout=100
// ns per read of a symbol-keyed property, best of many short batches.
let sink = 0;
const N = 1000;
function run(name: string, f: () => void): void {
  for (let i = 0; i < 200; i++) f();
  let best = 1e9;
  const end = performance.now() + 80;
  while (performance.now() < end) {
    const t = performance.now();
    f();
    best = Math.min(best, ((performance.now() - t) * 1e6) / N);
  }
  console.log(name.padEnd(24) + best.toFixed(2));
}
const key = Symbol("key");
const other = Symbol("other");
const read = (o: any, k: any) => () => { let n = 0; for (let i = 0; i < N; i++) if (o[k] !== undefined) n++; sink += n; };
const wide: any = {};
for (let i = 0; i < 40; i++) wide[`name${i}`] = i;
wide[key] = 1;
const many: any = {};
for (let i = 0; i < 12; i++) many[Symbol(`s${i}`)] = i;
many[key] = 1;
class Holder { [key] = 1; get [other](): number { return 2; } }
run("own", read({ [key]: 1 }, key));
run("own after names", read({ a: 1, b: 2, c: 3, [key]: 1 }, key));
run("own of 41 keys", read(wide, key));
run("own of 13 symbols", read(many, key));
run("own undefined", read({ [key]: undefined }, key));
run("own getter", read({ get [key]() { return 1; } }, key));
run("own setter only", read({ set [key](_: number) {} }, key));
run("absent", read({ a: 1 }, key));
run("absent, other symbol", read({ [other]: 1 }, key));
run("absent of 40 names", read(Object.fromEntries(Object.entries(wide)), key));
run("inherited", read(Object.create({ [key]: 1 }), key));
run("inherited, 3 levels", read(Object.create(Object.create(Object.create({ [key]: 1 }))), key));
run("inherited getter", read(Object.create({ get [key]() { return 1; } }), key));
run("class field", read(new Holder(), key));
run("class getter", read(new Holder(), other));
run("array iterator", read([1, 2], Symbol.iterator));
run("function", read(Object.assign(() => 1, { [key]: 1 }), key));
run("null prototype", read(Object.assign(Object.create(null), { [key]: 1 }), key));
if (sink === 0.5) console.log(sink);
