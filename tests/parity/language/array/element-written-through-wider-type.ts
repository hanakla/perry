// A `string[]` or `number[]` goes to a parameter with a wider element type, which
// stores an object: a read of the element is no string and no number.
const log: string[] = [];
const item: object = {
  valueOf() { log.push("valueOf"); return "v"; },
  toString() { log.push("toString"); return "text"; },
};
const show = (name: string, ...values: unknown[]): void => {
  console.log(name, values.map((v) => typeof v + " " + (typeof v === "object" ? "" : String(v))).join(", "), "|", log.splice(0).join(" "));
};
function store(list: (string | number | object)[], at: number): void { list[at] = item; }

function literal(): void {
  const names: string[] = ["a", "b"];
  store(names, 1);
  show("chain", "[" + names[1] + "]" + names[0]);
  show("members", names[1].length, names[1] === "text", names[1] ? 1 : 0);
  show("less", names[1] < "w");
  show("argument", "a text".indexOf(names[1]));
}
literal();

function pushed(): void {
  const names: string[] = [];
  names.push("a");
  names.push("b");
  store(names, 0);
  show("pushed", "[" + names[0] + "]" + names[1]);
}
pushed();

function nested(): void {
  const rows: string[][] = [["a"], ["b"]];
  store(rows[1], 0);
  show("nested", "[" + rows[1][0] + "]" + rows[0][0]);
}
nested();

function pair(): void {
  const entry: [string, number] = ["a", 1];
  store(entry, 0);
  show("tuple", "[" + entry[0] + "]" + entry[1]);
}
pair();

function alias(): void {
  const names: string[] = ["a", "b"];
  const other: (string | object)[] = names;
  other[1] = item;
  show("alias", "[" + names[1] + "]" + names[0]);
}
alias();

function untouched(): void {
  const names: string[] = ["a", "b"];
  show("untouched", "[" + names[1] + "]" + names[0], names[1].length);
}
untouched();
