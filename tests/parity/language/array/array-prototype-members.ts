// Array.prototype as the realm makes it: its keys, their descriptors, the name
// and length of its methods, and the functions it shares.
const proto: any = Array.prototype;
const flags = (d: PropertyDescriptor) =>
  `${d.writable ? "w" : "-"}${d.enumerable ? "e" : "-"}${d.configurable ? "c" : "-"}`;
for (const key of Reflect.ownKeys(proto).sort((a, b) => (String(a) < String(b) ? -1 : 1))) {
  const d = Object.getOwnPropertyDescriptor(proto, key)!;
  const f: any = d.value;
  console.log(String(key), flags(d), typeof f === "function" ? `${f.name} ${f.length} ${Object.hasOwn(f, "prototype")}` : typeof f);
}
console.log(proto.values === proto[Symbol.iterator], proto.constructor === Array);
console.log(Array.isArray(proto), proto.length, Object.keys(proto).length, Object.isFrozen(proto));
const unscopables = proto[Symbol.unscopables];
console.log(Object.getPrototypeOf(unscopables), Object.keys(unscopables).join());
console.log(Int8Array.prototype.toString === proto.toString);

const list: any = [3, 1, 2];
console.log(list.map((x: number) => x * 2).join(), [...list].length, list.at(-1), list.concat([4]).length);
