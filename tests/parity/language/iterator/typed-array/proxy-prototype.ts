// A typed array whose prototype is a Proxy asks the Proxy for `Symbol.iterator`.
// The other files here write `Symbol.iterator` elsewhere: one write in a program can hide
// that another is missed.
let asked = 0;
const sources: [string, any][] = [
  ["bytes", new Uint8Array([1, 2, 3])],
  ["floats", new Float32Array([1.5, 2.5])],
  ["buffer", Buffer.from([1, 2, 3])],
];
for (const [, source] of sources) {
  Object.setPrototypeOf(source, new Proxy(Object.getPrototypeOf(source), {
    get(target, key, receiver) {
      if (key === Symbol.iterator) asked++;
      return Reflect.get(target, key, receiver);
    },
  }));
}
const consumers: [string, (x: any) => any][] = [
  ["spread", (x) => [...x]],
  ["argument", (x) => ((...rest: any[]) => rest)(...x)],
  ["from", (x) => Array.from(x)],
  ["mapped", (x) => Array.from(x, (value: any) => value * 10)],
  ["pattern", (x) => { const [first, ...rest] = x; return [first, rest.length]; }],
  ["set", (x) => [...new Set(x)]],
];
for (const [label, source] of sources) {
  for (const [name, use] of consumers) console.log(label, name, use(source).join());
  let seen = "";
  for (const value of source) seen += value;
  console.log(label, "loop", seen);
}
console.log(asked);
