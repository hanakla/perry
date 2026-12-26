// parity-env: PERRY_VERIFY_FACTS=1
// The largest, the smallest and the last element of declared number arrays
// whose elements, or whose starting value, are not all Numbers.
const N = 8;
function max(a: number[], m = -Infinity): number {
  for (let i = 0; i < N; i++) if (a[i] > m) m = a[i];
  return m;
}
function maxLocal(a: number[]): number {
  let m = -Infinity;
  for (let i = 0; i < N; i++) if (a[i] > m) m = a[i];
  return m;
}
function maxCounted(a: number[]): number {
  let m = -Infinity;
  for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i];
  return m;
}
function minFromFirst(a: number[]): number {
  let m = a[0];
  for (let i = 1; i < N; i++) if (a[i] < m) m = a[i];
  return m;
}
function maxFromNothing(a: number[]): number | undefined {
  let m: number | undefined;
  for (let i = 0; i < N; i++) if (m === undefined || a[i] > m) m = a[i];
  return m;
}
function range(a: number[]): string {
  let low = Infinity, high = -Infinity, at = -1;
  for (let i = 0; i < N; i++) {
    if (a[i] < low) low = a[i];
    if (a[i] > high) { high = a[i]; at = i; }
  }
  return `${low} ${high} ${at}`;
}
function last(a: number[]): number {
  let v = 0;
  for (let i = 0; i < N; i++) v = a[i];
  return v;
}
function firstOver(a: number[], limit: number): string {
  let m = -Infinity;
  for (let i = 0; i < N; i++) {
    if (a[i] > m) m = a[i];
    if (m > limit) break;
  }
  return `${typeof m} ${m}`;
}
function thrown(a: number[], limit: number): string {
  let m = -Infinity;
  try {
    for (let i = 0; i < N; i++) {
      if (a[i] > m) m = a[i];
      if (m > limit) throw new RangeError("over");
    }
  } catch (e) {
    return `${(e as Error).message} ${m}`;
  }
  return `none ${m}`;
}

const plain = (): number[] => [3, 1, 4, 1.5, 9, 2, 6, -5];
const cases: [string, () => number[]][] = [
  ["numbers", plain],
  ["zeros", () => [0, -0, 0, -0, 0, -0, 0, -0]],
  ["NaN first", () => [NaN, 1, 2, 3, 4, 5, 6, 7]],
  ["NaN inside", () => [1, 2, NaN, 3, 4, 5, 6, 7]],
  ["hole", () => { const a = plain(); delete a[4]; return a; }],
  ["hole first", () => { const a = plain(); delete a[0]; return a; }],
  ["undefined", () => { const a = plain(); a[5] = undefined as any; return a; }],
  ["null", () => { const a = [-1, -2, -3, -4, -5, -6, -7, -8]; a[5] = null as any; return a; }],
  ["string", () => { const a = plain(); a[2] = "50" as any; return a; }],
  ["object", () => { const a = plain(); a[6] = { valueOf: () => 70, toString: () => "seventy" } as any; return a; }],
  ["short", () => [2, 7, 1]],
  ["empty", () => []],
];
for (const [name, make] of cases) {
  console.log(name, max(make()), max(make(), 5), max(make(), undefined), max(make(), "4" as any));
  console.log(name, maxLocal(make()), maxCounted(make()), minFromFirst(make()), maxFromNothing(make()));
  console.log(name, range(make()), "last", last(make()), typeof last(make()));
  console.log(name, firstOver(make(), 3), thrown(make(), 3), thrown(make(), 100));
}
