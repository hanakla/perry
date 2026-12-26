// parity-env: PERRY_VERIFY_FACTS=1
// The source of an object pattern: null and undefined throw before any name,
// default or key of the pattern is evaluated, and every other value is read.
const log: string[] = [];
const note = (what: string): string => (log.push(what), what);

function read(source: any): string {
  const { length, [note("key")]: missing = note("default") } = source;
  return `${String(length)} ${missing}`;
}
function parameter({ length }: any): string {
  return String(length);
}
function assignment(source: any): string {
  let length: any;
  ({ length } = source);
  return String(length);
}
function empty(source: any): string {
  const {} = source;
  return "no name";
}

const sources: [string, any][] = [
  ["object", { length: 1 }],
  ["getter", { get length() { return note("getter"); } }],
  ["proxy", new Proxy({ length: 3 }, { get: (target: any, key) => (note("trap " + String(key)), target[key]) })],
  ["array", [1, 2]],
  ["string", "abc"],
  ["empty string", ""],
  ["zero", 0],
  ["NaN", NaN],
  ["false", false],
  ["bigint", 1n],
  ["symbol", Symbol("s")],
  ["function", (a: any, b: any) => [a, b]],
  ["null", null],
  ["undefined", undefined],
];
for (const f of [read, parameter, assignment, empty]) {
  for (const [name, source] of sources) {
    try {
      console.log(f.name, name, f(source));
    } catch (e) {
      console.log(f.name, name, (e as Error).constructor.name, (e as Error).message);
    }
  }
}
console.log(log.join());
