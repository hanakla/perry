// A subclass that defines no `Symbol.iterator` keeps the one of typed arrays.
class Bytes extends Uint8Array { sum(): number { return this.reduce((a, b) => a + b, 0); } }
class Floats extends Float32Array {}
class Vector extends Floats { get x(): number { return this[0]; } }
const sources: [string, any][] = [
  ["bytes", new Bytes([1, 2, 3])],
  ["floats", new Floats([1.5, 2.5])],
  ["vector", new Vector([3.5, 4.5])],
];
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
