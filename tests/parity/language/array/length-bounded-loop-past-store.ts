// A loop bounded by `a.length` reads and stores keys that lie past the
// array's store: `new Array(n)` and an assigned `length` leave the length
// above the capacity. Such a key is absent on a read and added on a store.

function countUndefined(a: any[]): number {
  let c = 0;
  for (let i = 0; i < a.length; i++) if (a[i] === undefined) c++;
  return c;
}
function sum(a: number[]): number {
  let t = 0;
  for (let i = 0; i < a.length; i++) t += a[i];
  return t;
}
function fill(a: any[], v: any): void {
  for (let i = 0; i < a.length; i++) a[i] = v;
}
function fillOdd(a: number[]): void {
  for (let i = 0; i < a.length; i++) a[i] = i * 2 + 1;
}

const wide: any[] = new Array(70000);
wide[0] = 1;
wide[69999] = 2;
console.log(countUndefined(wide), wide.length);

const stretched: any[] = [1, 2, 3];
stretched.length = 5000;
console.log(countUndefined(stretched), sum(stretched as number[]));
fill(stretched, 4);
console.log(stretched.length, stretched[3], stretched[4999], countUndefined(stretched));

const numbers: number[] = new Array(40000);
console.log(sum(numbers));
fillOdd(numbers);
console.log(numbers.length, numbers[39999], sum(numbers));

const objects: any[] = new Array(3000);
for (let round = 0; round < 10; round++) {
  for (let i = 0; i < objects.length; i++) objects[i] = { round, i };
}
let check = 0;
for (let i = 0; i < objects.length; i++) check += objects[i].round + objects[i].i;
console.log(check);
