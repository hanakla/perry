// A `Symbol.iterator` written on the prototype of a `Uint8Array` through a variable of type
// `any`: no name says that the target is a builtin prototype.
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
const proto: any = Object.getPrototypeOf(new Uint8Array(1));
proto[Symbol.iterator] = reversed;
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
