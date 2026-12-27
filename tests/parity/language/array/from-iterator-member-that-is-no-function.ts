// `Array.from` reads `Symbol.iterator` with GetMethod: `null` and `undefined`
// leave the source an array-like object, and another value that is no function
// is an error, with and without a function to map.
const show = (label: string, ...values: unknown[]): void => console.log(label, ...values);
const attempt = (label: string, source: any): void => {
  for (const [form, read] of [["plain", () => Array.from(source)], ["mapped", () => Array.from(source, (x) => [x])]] as [string, () => any[]][]) {
    try { show(`${label} ${form}`, JSON.stringify(read())); } catch (error) { show(`${label} ${form}`, (error as Error).name); }
  }
};
const like = (member: any): any => ({ length: 2, 0: "x", 1: "y", [Symbol.iterator]: member });
attempt("null", like(null));
attempt("undefined", like(undefined));
attempt("number", like(1));
attempt("string", like("next"));
attempt("object", like({}));
attempt("function", like(function* (this: any) { yield this.length; }));
attempt("bound function", like(function* (this: any) { yield this.name; }.bind({ name: "bound" })));
attempt("proxy function", like(new Proxy(function* () { yield "proxied"; }, {})));
attempt("not an object", like(() => 1));
attempt("inherited null", Object.create(like(null)));
attempt("null over a method", Object.assign(Object.create({ *[Symbol.iterator]() { yield 1; } }), { length: 1, 0: "own", [Symbol.iterator]: null }));
attempt("no member", { length: 1, 0: "x" });
