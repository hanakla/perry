// A pattern that stops before the end closes the iterator of a Set, a Map or a
// string: `return` is found on the iterator itself and on a prototype it was
// given, and an iterator without one closes with nothing to call.
const makers: [string, () => any][] = [
  ["set", () => new Set([1, 2, 3]).values()],
  ["map", () => new Map([[1, 2], [3, 4], [5, 6]]).values()],
  ["string", () => "a😀c"[Symbol.iterator]()],
];
for (const [kind, make] of makers) {
  const log: string[] = [];
  const close = function (this: any) { log.push("return"); return {}; };

  const plain = make();
  let a: any, b: any;
  [a, b] = plain;
  log.push(`${a} ${b} then ${String(plain.next().value)}`);

  const parent = Object.create(Object.getPrototypeOf(plain));
  parent.return = close;
  const moved = make();
  Object.setPrototypeOf(moved, parent);
  [a] = moved;
  log.push(`moved ${a}`);

  const getter = make();
  Object.defineProperty(getter, "return", { get() { log.push("get"); return undefined; } });
  [a] = getter;
  log.push(`getter ${a}`);

  const throws = make();
  throws.return = close;
  try {
    const target: any = { set x(_: any) { throw "setter"; } };
    [target.x] = throws;
  } catch (e) { log.push(String(e)); }

  const done = make();
  done.return = close;
  const [p, q, r, s] = done;
  log.push(`done ${p} ${q} ${r} ${s}`);
  console.log(kind, log.join(" | "));
}
