// `s = s + a + b` in a loop: each `+` converts its operand, with the default
// hint, before the next operand is evaluated.
const log: string[] = [];
const both = (name: string): any => ({
  valueOf: () => (log.push(`${name}.valueOf`), `${name}V`),
  toString: () => (log.push(`${name}.toString`), `${name}S`),
});
const next = (name: string): any => (log.push(`eval ${name}`), both(name));
const show = (label: string, value: unknown): void => console.log(label, value, log.splice(0).join(" "));

function objects(): string {
  let s = "<";
  for (let i = 0; i < 2; i++) s = s + "[" + next("a") + next("b") + "]";
  return s;
}
show("objects", objects());

function noLiteral(): string {
  let s = "<";
  for (let i = 0; i < 2; i++) s = s + next("a") + next("b");
  return s;
}
show("no literal", noLiteral());

function compound(): string {
  let s = "<";
  for (let i = 0; i < 2; i++) s += next("a") + next("b");
  return s;
}
show("compound", compound());

function changes(): string {
  let s = "<";
  const o: any = { v: 1, valueOf() { return this.v; } };
  for (let i = 0; i < 2; i++) s = s + "." + o + (o.v++, ",") + o;
  return s;
}
show("changes", changes());

function mixed(a: any, b: any): string {
  let s = "<";
  for (let i = 0; i < 2; i++) s = s + "." + a + b;
  return s;
}
show("primitives", mixed(null, undefined) + mixed(true, 10n) + mixed([1, 2], {}) + mixed(-0, 1.5));
show("hint", mixed({ [Symbol.toPrimitive]: (hint: string) => hint }, "日"));
for (const pair of [[Symbol("x"), "b"], [both("a"), Symbol("x")], [Symbol("x"), both("b")]]) {
  try {
    show("symbol", mixed(pair[0], pair[1]));
  } catch (e) {
    show("symbol", (e as Error).name);
  }
}

// The conversion appends to the string on the left, which the `+` has read
// already.
let grown = "<";
const grows: any = { valueOf: () => ((grown = grown + "x" + "y"), "V") };
for (let i = 0; i < 3; i++) grown = grown + "." + grows + ",";
console.log(grown);

function captured(): string {
  let s = "<";
  const o: any = { toString: () => ((s = s + "long text that needs room" + "!"), "T") };
  for (let i = 0; i < 3; i++) s = s + "-" + o + "-" + o;
  return s;
}
console.log(captured());

// Text of every length, and enough rounds for the string to move.
function numbers(n: any): string {
  let s = "";
  for (let i = 0; i < 3000; i++) s = s + "[" + n + "]" + i;
  return s;
}
for (const n of [7, "seven", null]) {
  const s = numbers(n);
  console.log(s.length, s.slice(0, 20), s.slice(-20));
}
