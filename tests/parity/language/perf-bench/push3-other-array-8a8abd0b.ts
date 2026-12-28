// perry-test: run-timeout=100
// push(a, b, c), after a single-value push filled another array.
const N = 2000;
let sink = 0;
const list: number[] = [];
function measure(name: string, f: () => number): void {
  for (let i = 0; i < 300; i++) sink += f();
  let best = 1e9;
  for (let r = 0; r < 15; r++) {
    const t = performance.now();
    for (let i = 0; i < 60; i++) sink += f();
    best = Math.min(best, (performance.now() - t) / 60 * 1000);
  }
  console.log(name + '\t' + best.toFixed(2));
}
const three = (): number => { list.length = 0; for (let i = 0; i < N; i++) list.push(i, i, i); return list.length; };
const other: number[] = [];
const single = (): number => { other.length = 0; for (let i = 0; i < 3 * N; i++) other.push(i); return other.length; };
measure('push 1 arg', single);
measure('push 3 args', three);
console.log('sink\t' + sink);
