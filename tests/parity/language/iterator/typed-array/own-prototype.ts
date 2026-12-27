// A typed array with a prototype of its own is iterated with what that has.
// The other files here write `Symbol.iterator` elsewhere: one write in a program can hide
// that another is missed.
function* reversed(this: any): Generator<any> {
  for (let i = this.length - 1; i >= 0; i--) yield this[i];
}
const sources: [string, any][] = [
  ["bytes", new Uint8Array([1, 2, 3])],
  ["floats", new Float32Array([1.5, 2.5])],
  ["buffer", Buffer.from([1, 2, 3])],
];
for (const [, source] of sources) {
  const members = { [Symbol.iterator]: { value: reversed } };
  Object.setPrototypeOf(source, Object.create(Object.getPrototypeOf(source), members));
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
