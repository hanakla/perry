// `o.name = v` on an object whose keys were added by `o[k] = v`, and on the copy of a class instance.
const show = (label: string, o: any) => {
  const seen: string[] = [];
  for (const k in o) seen.push(k);
  console.log(label, seen.join(), Object.keys(o).join(), JSON.stringify(o), JSON.stringify(structuredClone({ ...o })));
};
const attempt = (label: string, f: () => void) => {
  try { f(); console.log(label, "stored"); } catch (e: any) { console.log(label, e.name); }
};
const build = (...names: string[]) => { const o: any = {}; for (const n of names) o[n] = n + "!"; return o; };
class Point { x: number; y: string; constructor(i: number) { this.x = i; this.y = "y" + i; } }

const a = build("m", "n");
a.z = 1; a.longerNameThanFiveBytes = "long"; a.z = 2; a.m = { deep: true };
show("add", a);
delete a.z; delete a.m;
a.m = 3; a.w = 4; a.z = 5;
show("delete and add again", a);
a[7] = "seven"; a["2"] = "two"; a.last = undefined;
show("index keys", a);

const mixed: any = { p: 1, q: 2 };
for (const k of ["r", "s"]) mixed[k] = k;
delete mixed.p;
mixed.t = 6; mixed.p = 7;
show("literal keys first", mixed);

for (const copy of [{ ...new Point(1) } as any, { ...new Point(2), z: 1, x: "over" } as any]) {
  copy.late = 1; copy.y = null; copy.last = [2];
  show("class copy", copy);
  delete copy.late;
  copy.late = 3;
  show("class copy again", copy);
}

const setterProto: any = { set seen(v: number) { console.log("setter", v); this.stored = v; } };
Object.defineProperty(setterProto, "fixed", { value: 1, writable: false });
const child: any = Object.create(setterProto);
for (const k of ["c", "d"]) child[k] = k;
child.seen = 9; child.plain = 10;
attempt("inherited read-only", () => { child.fixed = 2; });
show("setter on the prototype", child);
setterProto.plain2 = 1;
Object.defineProperty(setterProto, "e", { set(v) { console.log("later setter", v); }, configurable: true });
child.e = 11; child.plain2 = 12;
show("prototype changed", child);

for (const lock of [Object.freeze, Object.seal, Object.preventExtensions]) {
  const o = lock(build("f", "g"));
  attempt(lock.name + " add", () => { o.h = 1; });
  attempt(lock.name + " write", () => { o.f = 1; });
  show(lock.name, o);
}

const bare: any = Object.create(null);
for (const k of ["i", "j"]) bare[k] = k;
bare.k = 1; bare.toString = 2; bare.constructor = 3;
console.log(Object.keys(bare).join(), bare.toString, bare.constructor);

const own = build("u", "v");
Object.defineProperty(own, "g", { get() { return 42; }, enumerable: true, configurable: true });
own.after = 1;
attempt("own getter", () => { own.g = 1; });
show("own getter", own);
const proto = { inherited: 1 };
const relinked = build("a", "b");
relinked.__proto__ = proto;
relinked.own = 2;
console.log(Object.getPrototypeOf(relinked) === proto, relinked.inherited, Object.keys(relinked).join());

const added = (o: any, i: number) => {
  o.k0 = i; o.k1 = [i]; o.k2 = "s" + i; o.k3 = i; o.k4 = { i }; o.k5 = i; o.k6 = i; o.k7 = i; o.k8 = i; o.k9 = i;
  return o;
};
let total = 0;
for (let i = 0; i < 3000; i++) {
  const o = added(build("m", "n"), i);
  total += o.k1[0] + o.k4.i + o.k2.length + Object.keys(o).length;
}
console.log(total);
