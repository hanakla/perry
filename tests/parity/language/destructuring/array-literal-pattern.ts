// A pattern over an array literal runs without an iterator, so only the order of
// its elements, targets and defaults shows.
// (`Object.defineProperty`, a `Symbol.iterator` member and a store under a
// computed key can bring the iterator back for the whole program, so this one has
// none of them.)
const show = (label: string, ...values: unknown[]): void => console.log(label, ...values);

function swaps(): string {
  let a: any = 1;
  let b: any = "two";
  const list: any[] = [1, 2, 3];
  const point = { x: 1, y: 2 };
  for (let i = 0; i < 3; i++) [a, b] = [b, a];
  for (let i = 0; i < 3; i++) [list[0], list[1]] = [list[1], list[0]];
  [point.x, point.y] = [point.y, point.x];
  let c: any;
  let d: any;
  [c, , d = "d"] = [a, b];
  let e: any;
  let rest: any;
  [e, ...rest] = [1, 2, 3];
  let f: any;
  let g: any;
  [[f], { g }] = [[1], { g: 2 }] as any;
  return JSON.stringify([a, b, list, point, c, d, e, rest, f, g]);
}
show("swaps", swaps());

// Elements, then per position the target, the default and the write.
{
  const log: string[] = [];
  const note = (name: string, value?: unknown): any => {
    log.push(name);
    return value;
  };
  const o: any = {
    set first(value: number) {
      log.push(`first=${value}`);
    },
    set second(value: number) {
      log.push(`second=${value}`);
    },
  };
  [note("target 1", o).first = note("default 1", 5), note("target 2", o).second = note("default 2", 6)] = [
    note("a"),
    note("b", 4),
  ];
  show("order", log.join(" "));
}

// What a target throws leaves the pattern, with the names before it written.
{
  const o: any = {
    set x(_: unknown) {
      throw new Error("setter");
    },
  };
  let a: any = "before";
  try {
    [a, o.x] = ["literal", 1];
  } catch (error) {
    show("target throws", a, (error as Error).message);
  }
  try {
    [a, late] = [1, 2];
  } catch (error) {
    show("dead zone", a, (error as Error).constructor.name);
  }
  let late: any = 0;
  try {
    var [kept, lost = o.missing.y] = ["kept"] as any;
  } catch (error) {
    show("default throws", kept, lost, (error as Error).constructor.name);
  }
  show("late", late);
}

// The handler around the pattern belongs to the program, not to the pattern.
function outer(o: any): string {
  let a: any;
  try {
    try {
      [a, o.x] = [1, 2];
      return "no error";
    } finally {
      show("finally", a);
    }
  } catch (error) {
    return (error as Error).message;
  }
}
show("outer", outer({}), outer({ set x(_: unknown) { throw new Error("inner"); } }));

function f(a: any, b: any): string {
  const [x = b, y = x, z] = [a, , b];
  return `${x},${y},${z}`;
}
show("declaration", f(1, 2), f(undefined, 2));
function* inGenerator(a: any, b: any): Generator<unknown> {
  [a, b] = [b, a];
  yield `${a},${b}`;
  [a, b] = [yield "first", yield "second"];
  return `${a},${b}`;
}
{
  const steps = inGenerator(1, 2);
  show("generator", steps.next().value, steps.next().value, steps.next("x").value, steps.next("y").value);
}
async function inAsync(a: any, b: any): Promise<string> {
  [a, b] = [await b, await a];
  return `${a},${b}`;
}
inAsync(1, 2).then((text) => show("async", text));
