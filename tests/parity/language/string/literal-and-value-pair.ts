// A concatenation of exactly two operands, one of them a literal or a
// conversion, whose other operand has no proven type. It shares the lowering of
// longer chains, so this watches the text, the hint and the order of a pair.

const values: any[] = [
  0, -0, 42, -9999999, 100000000, 1.5, NaN, "", "s", "日", "a longer heap string", undefined, null, true, 9n,
  { toString: () => "ts", valueOf: () => 1 },
];
for (const v of values) {
  console.log(`p${v}`, `${v}s`, "p" + v, v + "s", `${v}${v}`, "p" + String(v), `prefix-${v}`);
}

// A small integer beside a short literal is built in place; the edges are where
// the result stops fitting in five bytes, for each length of the literal.
const edges = [
  -10000, -9999, -1000, -999, -100, -99, -10, -9, -1, -0, 0, 1, 9, 10, 99, 100, 999, 1000, 9999, 10000, 99999, 100000,
  0.5, 9.5, -0.5, NaN, Infinity, 1e21,
];
for (let i = 0; i < edges.length; i++) {
  const n = edges[i] * 1;
  const pairs = [`a${n}`, `ab${n}`, `abc${n}`, `abcd${n}`, `abcde${n}`, `${n}a`, `${n}ab`, `${n}abc`, `${n}abcd`, n + "px"];
  const sums = ["a" + n, "abcd" + n, "user-" + n, "12345678" + n, "123456789" + n];
  const texts = ["", "x", "wxyz", "vwxyz", "日", "é"].map((s) => `${n}${s}|${s}${n}|a${s}|${s}b`);
  const all = [...pairs, ...sums, `${n}${i}`, `${i}${n}`, `${n}${n}`, ...texts];
  console.log(all.join(" "), all.map((text) => text.length).join());
}

const log: string[] = [];
const seen = (name: string): string => (log.push("eval " + name), name);
const traced: any = {
  toString: () => (log.push("toString"), "S"),
  valueOf: () => (log.push("valueOf"), "V"),
};
const hinted: any = { [Symbol.toPrimitive]: (hint: string) => hint };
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

attempt("add hint", () => hinted + "a");
attempt("template hint", () => `a${hinted}`);
attempt("add object", () => "a" + traced);
attempt("String() first", () => String(traced) + seen("x"));
attempt("add symbol", () => symbol + "a");
attempt("template symbol", () => `a${symbol}`);
attempt("String(symbol)", () => "a" + String(symbol));
