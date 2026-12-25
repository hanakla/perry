// An array literal is born in one step from its first spread and the values
// around it. A value after the spread joins that step only when nothing can
// tell that it was evaluated before the iteration.
const show = (label: string, ...values: any[]): void => console.log(label, JSON.stringify(values));
const o = { v: 1 };
const sources: [string, any][] = [
  ["empty", []],
  ["numbers", [1, -0, NaN]],
  ["objects", [{ a: 1 }, o]],
  ["mixed", [null, undefined, true, 2, "s", o]],
  ["holes", [1, , 3]],
  ["set", new Set([1, o])],
];
for (const [label, source] of sources) {
  show(label, [0, ...source, 1], [o, ...source, o], ["a", 1, ...source, 2, "b"]);
  show(label, [o, ...source, 1, ...source, 2, ...source, o], [, ...source, , 1]);
  const copy: any[] = [o, ...source, o];
  copy.push(1.5, "tail");
  show(label, copy.length, copy[0] === o, copy.at(-3) === o, copy.at(-1), 1 in copy);
}

// What the iteration changes is seen by the values after it, not before it.
const log: string[] = [];
const say = (s: string): string => (log.push(s), s);
let shared = 1;
const changed = (): any[] => {
  let local = 1;
  function* step(): Generator<string> {
    log.push("iterate");
    local++;
    shared++;
    yield say("item");
  }
  return [local, shared, say("before"), ...step(), local, shared, say("after")];
};
show("order", changed(), log);

// A value after the spread with an effect of its own waits for the iteration.
const counted = (value: any): any => {
  let n = 0;
  try {
    return [n++, ...value, n++, n];
  } catch (e) {
    return [(e as Error).name, n];
  }
};
show("updates", counted([9]), counted(5));
class Base {}
class Derived extends Base {
  first: string;
  constructor(value: any) {
    let first = "none";
    try {
      [...value, this];
    } catch (e) {
      first = (e as Error).name;
    }
    super();
    this.first = first;
  }
}
show("this before super", new Derived([1]).first, new Derived(5).first);

// Arrays of objects that have holes after all: the collector's claim about
// their slots does not prove that every one is filled.
const cut: any[] = [{ i: 1 }, { i: 2 }, { i: 3 }];
cut.length = 1;
cut.length = 3;
show("objects then holes", [...cut], 1 in [...cut], [o, ...cut, o]);
const deleted: any[] = [{ i: 1 }, { i: 2 }, o];
delete deleted[0];
show("deleted", [...deleted], [o, ...deleted]);
export {};
