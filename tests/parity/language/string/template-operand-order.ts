// `${v}` and `String(v)` as operands of a longer string whose type is not
// proven. A number goes to the concatenation unconverted; every other value
// converts at its own place, before the operands behind it are evaluated.

// Values on both sides of the test that tells a number from the rest.
const values: any[] = [
  7, -0, 1.5, NaN, -Infinity, "", "x", "a longer heap string", undefined, null, true, 12n, [1, [2, 3]], {},
  { toString: () => "ts", valueOf: () => 7 },
];
for (const v of values) console.log(`a${v}b`, "a" + String(v) + "b", `${v}-${1234}-${v}`);

const log: string[] = [];
const seen = (name: string): string => (log.push("eval " + name), name);
const traced = (name: string): any => ({
  toString: () => (log.push(name + ".toString"), name + "S"),
  valueOf: () => (log.push(name + ".valueOf"), name + "V"),
});
const hinted: any = { [Symbol.toPrimitive]: (hint: string) => (log.push("hint " + hint), hint) };
const symbol: any = Symbol("s");
function attempt(label: string, run: () => string): void {
  log.length = 0;
  let out: string;
  try {
    out = run();
  } catch (e) {
    out = (e as Error).constructor.name;
  }
  console.log(label, out, log.join(", "));
}

attempt("template", () => `${traced("p")}|${seen("x")}|${hinted}|${seen("y")}`);
attempt("String()", () => "<" + String(traced("p")) + seen("x") + String(hinted) + seen("y"));
// The bare operand of the first `+` converts after `String()` has run.
attempt("mixed", () => traced("p") + String(traced("q")) + seen("x"));
// The Symbol throws after the first conversion and before the last operand.
attempt("template symbol", () => `${traced("p")}|${symbol}|${seen("y")}`);
attempt("String(symbol)", () => "<" + String(symbol) + seen("y"));

// A number read before a later operand changes its source keeps its value.
const box: any = { id: 1 };
const change: any = { toString: () => ((box.id = 2), "changed") };
console.log(`${box.id}-${change}-${box.id}`);
