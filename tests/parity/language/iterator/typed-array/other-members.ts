// A read of `.buffer` and members of other names leave the iteration of a typed array alone.
const sources: [string, any][] = [
  ["bytes", new Uint8Array([1, 2, 3])],
  ["floats", new Float32Array([1.5, 2.5])],
  ["buffer", Buffer.from([1, 2, 3])],
];
const tag = Symbol("tag");
for (const [label, source] of [...sources]) {
  console.log(source.buffer.byteLength > 0);
  const named = source.slice();
  named.label = label;
  named[tag] = "other";
  sources.push([`named ${label}`, named]);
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
