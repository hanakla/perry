// perry-test: run-timeout=100
// ns per operation: copies of a typed array. `read` is one whose `.buffer` was read before,
// `sub` an instance of a subclass.
class SubBytes extends Uint8Array {}
class SubFloats extends Float32Array {}
let sink = 0;
function run(name: string, f: () => any): void {
  const warm = performance.now() + 60;
  while (performance.now() < warm) f();
  let best = 1e9;
  const end = performance.now() + 150;
  while (performance.now() < end) {
    const t = performance.now();
    for (let k = 0; k < 1000; k++) sink += f().length;
    best = Math.min(best, (performance.now() - t) * 1e3);
  }
  console.log(name.padEnd(28) + best.toFixed(2));
}
const makers: [string, (n: number) => any][] = [
  ["bytes", (n) => new Uint8Array(n).fill(7)],
  ["floats", (n) => new Float32Array(n).fill(1.5)],
  ["sub bytes", (n) => new SubBytes(n).fill(7)],
  ["sub floats", (n) => new SubFloats(n).fill(1.5)],
];
for (const [name, make] of makers) {
  for (const n of [3, 100]) {
    const plain = make(n);
    const read = make(n);
    sink += read.buffer.byteLength;
    run(`${name} ${n} spread`, () => [...plain]);
    run(`${name} ${n} from`, () => Array.from(plain));
    run(`${name} ${n} read spread`, () => [...read]);
    run(`${name} ${n} read from`, () => Array.from(read));
  }
}
if (sink < 0) console.log(sink);
