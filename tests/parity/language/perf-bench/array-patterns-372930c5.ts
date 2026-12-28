// perry-test: run-timeout=100
// ns per pattern: the forms that the array pattern changes were accepted with.
const N = 1000;
let sink = 0;
function run(name: string, f: () => void): void {
  const warm = performance.now() + 60;
  while (performance.now() < warm) f();
  let best = 1e9;
  const end = performance.now() + 200;
  while (performance.now() < end) {
    const t = performance.now();
    for (let k = 0; k < 10; k++) f();
    best = Math.min(best, ((performance.now() - t) * 1e5) / N);
  }
  console.log(name.padEnd(28) + best.toFixed(2));
}
const pairs: any[] = [[1, 2], [3, 4], [5, 6], [7, 8]];
const short: any[] = [[1], [3], [5], [7]];
const other = (): number => sink & 7;
function assigned(): void {
  let a: any = 0, b: any = 0;
  for (let i = 0; i < N; i++) { [a, b] = pairs[i & 3]; sink = (sink + a + b) | 0; }
}
function lastDefault(): void {
  for (let i = 0; i < N; i++) { const [a, b = other()] = short[i & 3]; sink = (sink + a + b) | 0; }
}
function swapped(): void {
  let a: any = 1, b: any = 2;
  for (let i = 0; i < N; i++) { [a, b] = [b, a]; sink = (sink + a) | 0; }
}
function rotated(): void {
  let a: any = 1, b: any = 2, c: any = 3;
  for (let i = 0; i < N; i++) { [a, b, c] = [b, c, a]; sink = (sink + a) | 0; }
}
run("[a, b] = p", assigned);
run("last default", lastDefault);
run("[a, b] = [b, a]", swapped);
run("[a, b, c] = [b, c, a]", rotated);
if (sink === 0.5) console.log(sink);
