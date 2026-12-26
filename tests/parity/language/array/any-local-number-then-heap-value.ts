// A local that holds Numbers in one iteration and a string, a BigInt or an
// object in another, in loops that allocate and in loops that do not.
function sum(a: any, start: any): any {
  let t = start;
  for (let i = 0; i < a.length; i++) t += a[i];
  return t;
}
const show = (v: any): string =>
  typeof v + " " + (Object.is(v, -0) ? "-0" : String(v));
console.log(show(sum([1, 2.5, 3], 0)));
console.log(show(sum([-0, -0], -0)));
console.log(show(sum([1, NaN, 3], 0)));
console.log(show(sum([Infinity, -Infinity, 1], 0)));
console.log(show(sum([1, "a", 3, 4], 0)));
console.log(show(sum(["x", 1, 2], "")));
console.log(show(sum([1n, 2n], 3n)));
console.log(show(sum([1, null, true, undefined], 0)));
console.log(show(sum([1, { valueOf: () => 40 }, { toString: () => "s" }, 2], 1)));
console.log(show(sum(new Uint8Array([250, 5, 7]), 0)));
console.log(show(sum(new Float64Array([0.1, 0.2]), 0)));
console.log(show(sum("abc", 0)));
console.log(show(sum({ length: 3, 0: 1, 2: 5 }, 0)));

// The start and the end of the loop see an object, its middle sees Numbers.
function swap(a: any, keep: any): any {
  let v = keep;
  let n = 0;
  for (let i = 0; i < a.length; i++) {
    if (i === 0) v = 0;
    v = v + a[i];
    n += v;
    if (i === a.length - 1) v = { keep, v, n };
  }
  return v;
}
console.log(JSON.stringify(swap([1, 2, 3], { name: "kept" })));
console.log(JSON.stringify(swap([], { name: "kept" })));

// Heap values live across the loop's own allocations.
function build(rounds: any): any {
  let last: any = 0;
  let total: any = 0;
  const kept: any[] = [];
  for (let i = 0; i < rounds; i++) {
    total = total + i * 0.5;
    last = i % 3 === 0 ? total : i % 3 === 1 ? "s" + i : { i, total };
    kept.push(last);
  }
  let numbers = 0;
  let text = 0;
  let objects = 0;
  for (let i = 0; i < kept.length; i++) {
    const v = kept[i];
    if (typeof v === "number") numbers += v;
    else if (typeof v === "string") text += v.length;
    else objects += v.total - v.i;
  }
  return [total, numbers, text, objects, typeof last].join();
}
console.log(build(3000));

// Two locals trade a Number and an object in every iteration.
function trade(n: any): string {
  let a: any = 1;
  let b: any = { hits: 0 };
  let out = 0;
  for (let i = 0; i < n; i++) {
    const c = a;
    a = b;
    b = c;
    if (typeof a === "number") out += a++;
    else a.hits += 1;
  }
  return out + ":" + JSON.stringify([a, b]);
}
console.log(trade(9), trade(10));

// A sum that the loop also reads, that an inner loop adds to, or that a catch
// sees after a throw in the middle.
function readBack(a: any): any {
  let t: any = 0;
  let last: any = 0;
  for (let i = 0; i < a.length; i++) {
    t += a[i];
    if (t > 3) last = t;
  }
  return [t, last].join();
}
function nested(a: any, b: any): any {
  let t: any = 0;
  for (let i = 0; i < a.length; i++) {
    t += a[i];
    for (let k = 0; k < b.length; k++) t += b[k] * a[i];
  }
  return t;
}
function caught(a: any, f: any): any {
  let t: any = 0;
  try {
    for (let i = 0; i < a.length; i++) {
      t += a[i];
      f(i);
    }
  } catch {
    return "caught at " + t;
  }
  return t;
}
console.log(readBack([1, 2, 3]), nested([1, 2, 3], [4, 5]), nested([1, "x"], [2]));
console.log(caught([1, 2, 3], () => 0), caught([1, 2, 3], (i: number) => { if (i === 1) throw 0; }));
