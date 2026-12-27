// A read past the end of an array of numbers is `undefined`, also where only the
// value of the binding, and no declared type, says that the elements are numbers.
const show = (tag: string, ...values: unknown[]): void => console.log(tag, values.map((v) => typeof v + ":" + String(v)).join(" "));

async function* tests(i: number) {
  yield 0;
  const a = [10, 20, 30];
  yield a[i] === undefined;
  yield a[i] !== undefined;
  yield undefined === a[i];
  yield a[i] == null;
  yield a[i] != null;
  yield a[i] === null;
  yield a[i] === a[i];
  yield a[i] ? "truthy" : "falsy";
  yield !a[i];
  yield a[i] ?? "none";
  yield a[i] || "none";
  yield typeof a[i];
  if (a[i] === undefined) yield "absent"; else yield "present";
  let steps = 0;
  while (a[i + steps] !== undefined) steps++;
  yield steps;
}
async function* constantKey() { yield 0; const a = [10, 20, 30]; yield a[5] === undefined; yield a[1] === undefined; yield a[2] != null; }
async function* pushed(n: number, i: number) { yield 0; const a: number[] = []; for (let k = 0; k < n; k++) a.push(k); yield a[i] === undefined; yield Math.max(a[i], 1); }
async function* bytes(i: number) { yield 0; const a = new Uint8Array(3); yield a[i] === undefined; yield a[i] == null; yield Math.abs(a[i]); }

// Number contexts convert the absent element to NaN.
async function* numbers(i: number) {
  yield 0;
  const a = [10, 20, 30];
  yield Math.abs(a[i]);
  yield Math.min(a[i], 5);
  yield -a[i];
  yield a[i] + 1;
  yield a[i] * 2;
  yield a[i] % 7;
  yield a[i] | 0;
  yield a[i] < 15;
}

// The last page of a list: the loop ends at the first absent price.
async function* totals(prices: number[]) {
  yield 0;
  const own = [...prices, 5];
  let sum = 0;
  for (let i = 0; own[i] !== undefined; i++) { sum += own[i]; if (i > 9) break; }
  yield sum;
}

function* plain(i: number) { yield 0; const a = [10, 20, 30]; yield a[i] === undefined; yield Math.abs(a[i]); }
async function awaited(i: number) { await 0; const a = [10, 20, 30]; return [a[i] === undefined, a[i] == null, Math.abs(a[i])]; }
function closure(i: number) { const a = [10, 20, 30]; const read = () => [a[i] === undefined, a[i] == null, Math.abs(a[i])]; return read(); }

async function all(tag: string, source: AsyncGenerator<unknown> | Generator<unknown>) {
  const values: unknown[] = [];
  for await (const v of source) values.push(v);
  show(tag, ...values);
}
async function main(): Promise<void> {
  for (const i of [1, 3, 7, -1]) {
    await all("tests", tests(i));
    await all("bytes", bytes(i));
    await all("numbers", numbers(i));
    await all("plain", plain(i));
    show("awaited", ...(await awaited(i)));
    show("closure", ...closure(i));
  }
  await all("constantKey", constantKey());
  for (const i of [3, 4]) await all("pushed", pushed(4, i));
  await all("totals", totals([1, 2]));
}
main();
