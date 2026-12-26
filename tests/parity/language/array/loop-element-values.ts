// parity-env: PERRY_VERIFY_FACTS=1
// `t += a[i]` and `t += a[i & 7]` over declared number arrays whose elements
// are not all Numbers, or stop being Numbers while the loop runs.
function counted(a: number[]): number {
  let t = 0;
  for (let i = 0; i < a.length; i++) t += a[i];
  return t;
}
function masked(a: number[], n: number): number {
  let t = 0;
  for (let i = 0; i < n; i++) t += a[i & 7];
  return t;
}
function maskedProduct(a: number[], n: number): number {
  let t = 1;
  for (let i = 0; i < n; i++) t = t * 0.5 - a[i & 7] * 2;
  return t;
}
function past(a: number[], n: number): number {
  let t = 0;
  for (let i = 0; i < n; i++) t += a[i];
  return t;
}
function countedWrite(a: number[], at: number): number {
  let t = 0;
  for (let i = 0; i < a.length; i++) {
    t += a[i];
    if (i === at) a[i + 1] = undefined as any;
  }
  return t;
}
function maskedWrite(a: number[], at: number): number {
  let t = 0;
  for (let i = 0; i < 16; i++) {
    t += a[i & 7];
    if (i === at) a[2] = undefined as any;
  }
  return t;
}

// `undefined` that arithmetic failed to convert prints its own type here.
function show(name: string, v: unknown): void {
  console.log(name, typeof v, v, v === undefined, JSON.stringify([v]));
}
const plain = (): number[] => [1, 2.5, -3, 4, 0, 6, 7, 8];
const cases: [string, () => number[]][] = [
  ["numbers", plain],
  ["negative zero", () => [-0, -0, -0, -0, -0, -0, -0, -0]],
  ["NaN", () => [1, NaN, 3, 4, 5, 6, 7, 8]],
  ["infinities", () => [Infinity, 1, -Infinity, 4, 5, 6, 7, 8]],
  ["hole", () => { const a = plain(); delete a[3]; return a; }],
  ["trailing holes", () => { const a = [1, 2]; a.length = 8; return a; }],
  ["undefined", () => { const a = plain(); a[3] = undefined as any; return a; }],
  ["null", () => { const a = plain(); a[3] = null as any; return a; }],
  ["string", () => { const a = plain(); a[3] = "s" as any; return a; }],
  ["object", () => { const a = plain(); a[3] = { valueOf: () => 40 } as any; return a; }],
  ["short", () => [1, 2, 3]],
  ["empty", () => []],
];
for (const [name, make] of cases) {
  show(name + " counted", counted(make()));
  show(name + " masked", masked(make(), 8));
  show(name + " masked twice", masked(make(), 20));
  show(name + " product", maskedProduct(make(), 8));
  show(name + " past the end", past(make(), 10));
}
for (const at of [0, 1, 6, 7, 9, 20]) {
  show("counted write at " + at, countedWrite(plain(), at));
  show("masked write at " + at, maskedWrite(plain(), at));
}
