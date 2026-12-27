// The callback methods of an array with a second argument, on a receiver whose
// type the compiler does not know. The second argument is the callback's `this`.
const untyped = (x: any): any => x;
const seen: unknown[] = [];
const flush = () => console.log(seen.splice(0).join());
function test(this: any, value: any, index: number, self: any): boolean {
  seen.push(`${value}/${index}/${Array.isArray(self)}/${this?.tag}`);
  return value === 2;
}
const given = { tag: "given" };
const run = (receiver: any): void => {
  const results = [
    () => receiver.forEach(test, given), () => receiver.map(test, given), () => receiver.filter(test, given),
    () => receiver.some(test, given), () => receiver.every(test, given), () => receiver.find(test, given),
    () => receiver.findIndex(test, given), () => receiver.findLast(test, given),
    () => receiver.findLastIndex(test, given), () => receiver.flatMap(test, given),
  ].map((call) => {
    try {
      return JSON.stringify(call()) ?? "undefined";
    } catch (e) {
      return (e as Error).name;
    }
  });
  console.log(results.join(" "));
  flush();
};

run([1, 2, 3]);
run([]);
run([1, , 3]);
run(new Uint8Array([1, 2]));

// A bound function and an arrow function ignore the given `this`.
untyped([1]).forEach(test.bind({ tag: "bound" }), given);
untyped([1]).forEach((v: unknown) => seen.push(v), given);
flush();
for (const bad of [undefined, 1, {}]) {
  try {
    untyped([1]).map(bad, given);
  } catch (e) {
    console.log(e instanceof TypeError);
  }
}

// An arguments object is no array.
function withArguments(..._: number[]): void {
  for (const call of [
    () => (arguments as any).length,
    (args: any) => args.forEach(test, given),
    (args: any) => args.map(test, given),
  ]) {
    try {
      console.log(call(untyped(arguments)));
    } catch (e) {
      console.log((e as Error).name);
    }
  }
}
withArguments(1, 2);
flush();

// The callback allocates, then uses the `thisArg` and the later elements.
untyped(["a", "b", "c"]).forEach(function (this: any, value: string) {
  let last: unknown;
  for (let i = 0; i < 2000; i++) last = { value, text: `${value}${i}` };
  seen.push(`${this.tag}${(last as any).text}`);
}, { tag: "after" });
flush();

// The method is read before its arguments run.
const late = untyped([1, 2]);
late.forEach((late.forEach = () => seen.push("late own"), test), given);
flush();

// Methods with no direct entry at all, and names that no array has.
const plain = untyped([3, 1, 2]);
for (const call of [
  () => plain.reverse(), () => plain.splice(1, 1, 7, 8), () => plain.unshift(0), () => plain.fill(5, 1, 2),
  () => plain.concat([9], 9), () => plain.flat(2), () => plain.toSpliced(0, 1), () => plain.copyWithin(0, 1),
  () => plain.push(1, 2, 3, 4, 5, 6), () => plain.toString(), () => plain.toLocaleString(),
  () => plain.hasOwnProperty(0), () => plain.valueOf() === plain, () => plain.nope(), () => plain.length(),
]) {
  try {
    seen.push(JSON.stringify(call()));
  } catch (e) {
    seen.push((e as Error).name);
  }
}
flush();

// The two own-property questions, with keys that the array has and has not.
for (const array of [plain, untyped([1, , 3]), untyped([])]) {
  for (const key of [0, 1, 99, "length", "forEach"]) {
    seen.push(array.hasOwnProperty(key), array.propertyIsEnumerable(key));
  }
  seen.push(array.isPrototypeOf([]), array.toString());
  flush();
}

// The callback changes the array.
const growing = untyped([1, 2, 3]);
growing.forEach(function (this: any, v: number) {
  seen.push(v + this.tag);
  if (v === 1) growing.push(4);
  if (v === 2) growing.pop(), growing.pop();
}, given);
flush();

class Loud extends Array<number> {
  map(...args: any[]): any { seen.push("own map"); return super.map(...(args as [any])); }
}
run(Loud.from([1, 2]));
const shadowed = untyped([1, 2]);
shadowed.filter = () => "own filter";
run(shadowed);
const relinked = untyped([1, 2]);
Object.setPrototypeOf(relinked, { __proto__: Array.prototype, some: () => "relinked" });
run(relinked);
run(new Proxy([1, 2], {}));

// A write to the prototype is seen by the next call. These rows stay last.
const { find } = Array.prototype;
(Array.prototype as any).find = () => "patched find";
run([1, 2]);
Array.prototype.find = find;
run([1, 2]);
