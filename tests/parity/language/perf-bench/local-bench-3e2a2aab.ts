// perry-test: run-timeout=100
let sink = 0;
function measure(name: string, count: number, run: () => number): void {
  for (let r = 0; r < 30; r++) sink += run();
  let best = 1e18;
  const end = performance.now() + 250;
  while (performance.now() < end) {
    const start = performance.now();
    for (let r = 0; r < 5; r++) sink += run();
    best = Math.min(best, ((performance.now() - start) * 1e6) / 5 / count);
  }
  console.log(name, best.toFixed(2), "ns");
}
const N = 1000;
const R = 20;
function localWriteNumbers(): number {
  const arr: number[] = [];
  for (let k = 0; k < N; k++) arr.push(0);
  for (let r = 0; r < R; r++) { for (let i = 0; i < arr.length; i++) arr[i] = i + r; }
  return arr[N - 1] + arr.length;
}
function localLiteralWrite(): number {
  let t = 0;
  for (let r = 0; r < N * R / 8; r++) {
    const arr: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < arr.length; i++) arr[i] = i + 1;
    t += arr[7];
  }
  return t;
}
function localReadNumbers(): number {
  const arr: number[] = [];
  for (let k = 0; k < N; k++) arr.push(k * 0.5);
  let t = 0;
  for (let r = 0; r < R; r++) { for (let i = 0; i < arr.length; i++) t += arr[i]; }
  return t;
}
function localUpdateNumbers(): number {
  const arr: number[] = [];
  for (let k = 0; k < N; k++) arr.push(k);
  for (let r = 0; r < R; r++) { for (let i = 0; i < arr.length; i++) arr[i] = arr[i] + 1; }
  return arr[N - 1];
}
function localWriteAny(v: any): number {
  const arr: any[] = [];
  for (let k = 0; k < N; k++) arr.push(k);
  for (let r = 0; r < R; r++) { for (let i = 0; i < arr.length; i++) arr[i] = v; }
  return arr.length;
}
function localReadAny(): number {
  const arr: any[] = [];
  for (let k = 0; k < N; k++) arr.push(k % 3 === 0 ? k : "s");
  let t = 0;
  for (let r = 0; r < R; r++) { for (let i = 0; i < arr.length; i++) { if (typeof arr[i] === "number") t++; } }
  return t;
}
function localWriteWithAlias(): number {
  const arr: number[] = [];
  for (let k = 0; k < N; k++) arr.push(0);
  const alias = arr;
  for (let r = 0; r < R; r++) { for (let i = 0; i < arr.length; i++) { arr[i] = i; alias; } }
  return alias[N - 1];
}
function localWriteReadingLength(): number {
  const arr: number[] = [];
  for (let k = 0; k < N; k++) arr.push(0);
  let t = 0;
  for (let r = 0; r < R; r++) { for (let i = 0; i < arr.length; i++) { t += arr.length; arr[i] = i + 1; } }
  return t + arr[N - 1];
}
function localWriteObjects(o: { v: number }): number {
  const arr: { v: number }[] = [];
  for (let k = 0; k < N; k++) arr.push(o);
  for (let r = 0; r < R; r++) { for (let i = 0; i < arr.length; i++) arr[i] = o; }
  return arr[N - 1].v;
}
const one = { v: 1 };
const COUNT = N * R;
measure("local write number[] = i + r", COUNT, () => localWriteNumbers());
measure("local literal number[] = i + 1", COUNT, () => localLiteralWrite());
measure("local read number[]", COUNT, () => localReadNumbers());
measure("local write number[] = a[i] + 1", COUNT, () => localUpdateNumbers());
measure("local write any[] = object", COUNT, () => localWriteAny(one));
measure("local write any[] = number", COUNT, () => localWriteAny(7));
measure("local read any[]", COUNT, () => localReadAny());
measure("local write number[], alias in body", COUNT, () => localWriteWithAlias());
measure("local write number[], length in body", COUNT, () => localWriteReadingLength());
measure("local write object[]", COUNT, () => localWriteObjects(one));
export {};
if (sink === 0.5) console.log(sink);
