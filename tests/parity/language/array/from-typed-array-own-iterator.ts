// `Array.from` of a typed array or a Buffer uses the `Symbol.iterator` that the
// program gave it, with and without a function.
const show = (label: string, ...values: unknown[]): void => console.log(label, ...values);
function* reversed(this: any): Generator<any> {
  try { for (let i = this.length - 1; i >= 0; i--) yield this[i]; } finally { show("closed"); }
}
const sources: [string, any][] = [
  ["bytes", new Uint8Array([1, 2, 3])],
  ["floats", new Float32Array([1.5, 2.5])],
  ["big", new BigInt64Array([1n, 2n])],
  ["buffer", Buffer.from("ab")],
  ["empty", new Int16Array(0)],
];
for (const [label, source] of sources) {
  show(label, Array.from(source).map(String).join());
  source[Symbol.iterator] = reversed;
  show(`${label} own`, Array.from(source).map(String).join());
  show(`${label} mapped`, Array.from(source, (x: any, i) => `${i}:${x}`).join());
  delete source[Symbol.iterator];
  show(`${label} deleted`, Array.from(source).map(String).join());
}
