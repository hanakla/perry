// Sites warmed with plain objects of the same keys, then given a source that stopped being plain: they
// have to take the full copy, which reads getters, skips hidden keys and gives default attributes.
function make(): any { return { a: 1, b: 2, c: 3 }; }
const site = (o: any): any => ({ ...o, z: 9 });
const merge = (o: any): any => ({ h: 0, ...o, ...o, z: 9 });
function show(label: string, r: any) {
  console.log(label, JSON.stringify(Object.getOwnPropertyDescriptors(r)), Object.isExtensible(r),
    Object.getOwnPropertySymbols(r).length, calls, Object.getPrototypeOf(r) === Object.prototype);
}
let calls = 0;
const kinds: [string, (o: any) => any][] = [
  ["plain", (o) => o],
  ["freeze", (o) => Object.freeze(o)],
  ["preventExtensions", (o) => Object.preventExtensions(o)],
  ["getter replaces", (o) => Object.defineProperty(o, "b", { get() { calls++; return "got" + calls; }, enumerable: true, configurable: true })],
  ["getter added", (o) => Object.defineProperty(o, "g", { get() { calls++; return "add" + calls; }, enumerable: true, configurable: true })],
  ["nonenumerable", (o) => Object.defineProperty(o, "b", { enumerable: false })],
  ["hidden added", (o) => Object.defineProperty(o, "h", { value: 5, enumerable: false })],
  ["readonly", (o) => Object.defineProperty(o, "b", { writable: false })],
  ["symbol added", (o) => { o[Symbol.for("s")] = 7; return o; }],
  ["deleted", (o) => { delete o.b; return o; }],
  ["deleted, readded", (o) => { delete o.a; o.a = 4; return o; }],
  ["prototype", (o) => Object.setPrototypeOf(o, { inherited: 1 })],
  ["enumerable again", (o) => { Object.defineProperty(o, "b", { enumerable: false }); return Object.defineProperty(o, "b", { enumerable: true }); }],
];
for (const [name, change] of kinds) {
  for (let i = 0; i < 3; i++) { site(make()); merge(make()); }
  const source = change(make());
  show(name, site(source));
  show(name + " merged", merge(source));
  // The first evaluation must not have taught the site this source.
  show(name + " again", site(source));
  show(name + " merged again", merge(source));
}
