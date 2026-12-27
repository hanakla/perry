// An array pattern that stops early closes a generator with its `return`: the
// `finally` blocks run, whatever they do, and the binding is already made.
const log: string[] = [];
const note = (label: string): void => { log.push(label); };
const flush = (name: string): void => { console.log(name, log.splice(0).join(" | ")); };
const attempt = (name: string, f: () => void): void => {
  try { f(); note("end"); } catch (e) { note(`caught ${e instanceof TypeError ? e.name : (e as Error).message}`); }
  flush(name);
};
let a: any, b: any;

function* plain() { yield 1; yield 2; yield 3; }
attempt("no finally", () => {
  const it = plain();
  [a, b] = it;
  note(`${a} ${b} then ${JSON.stringify(it.next())}`);
});
function* cleans() { try { yield 1; yield 2; } finally { note("finally"); } }
attempt("finally", () => { [a] = cleans(); note(`${a}`); });
attempt("declaration", () => { const [x = 5, y = 6] = cleans(); note(`${x} ${y}`); });
attempt("not started", () => { const [] = cleans(); });
attempt("exhausted", () => { [a, b, b] = cleans(); note(`${a} ${b}`); });

function* yields() { try { yield 1; } finally { note("before"); yield 2; note("after"); } }
attempt("finally yields", () => {
  const it = yields();
  [a] = it;
  note(`${a} then ${JSON.stringify(it.next())} ${JSON.stringify(it.next())}`);
});
function* returns() { try { yield 1; yield 2; } finally { note("finally"); return 9; } }
attempt("finally returns", () => { const it = returns(); [a] = it; note(`${a} then ${JSON.stringify(it.next())}`); });
function* throws() { try { yield 1; } finally { throw new Error("from finally"); } }
attempt("finally throws", () => { [a] = throws(); });
function* inner() { try { yield 1; yield 2; } finally { note("inner"); } }
function* outer() { try { yield* inner(); } finally { note("outer"); } }
attempt("delegates", () => { [a] = outer(); });
const objects = { next: () => ({ value: 7, done: false }), return: (v: any) => { note(`return ${v}`); return { done: true }; } };
function* overObject() { yield* { [Symbol.iterator]: () => objects } as any; }
attempt("delegates to an object", () => { [a] = overObject(); note(`${a}`); });
function* closesItself(): any { try { yield 1; } finally { try { self.return(); } catch (e) { note((e as Error).name); } } }
let self: any;
attempt("closes itself", () => { self = closesItself(); [a] = self; });

// The error of the pattern wins over the one of `finally`.
const target = { set x(_: any) { throw new Error("setter"); } };
attempt("target throws", () => { [target.x] = throws(); });
attempt("target throws, finally runs", () => { [target.x] = cleans(); });

// A `return` that is not the built-in one is called.
attempt("own return", () => {
  const it: any = cleans();
  it.return = function (...args: any[]) { note(`own ${this === it} ${args.length}`); return {}; };
  [a] = it;
});
attempt("own return is not an object", () => { const it: any = cleans(); it.return = () => 1; [a] = it; });
attempt("own return is undefined", () => { const it: any = cleans(); it.return = undefined; [a] = it; });
attempt("next as return", () => { const it: any = cleans(); it.return = it.next; [a] = it; note(JSON.stringify(it.next())); });
attempt("return of another generator", () => {
  const it: any = cleans();
  it.return = cleans().return.bind(plain());
  [a] = it;
  note(JSON.stringify(it.next()));
});
function* patched() { try { yield 1; } finally { note("finally"); } }
attempt("prototype of the function", () => {
  patched.prototype.return = function () { note("prototype"); return {}; };
  [a] = patched();
  delete patched.prototype.return;
  [a] = patched();
});
attempt("replaced prototype", () => {
  const it: any = cleans();
  Object.setPrototypeOf(it, { next: () => ({ value: 3, done: false }), [Symbol.iterator]() { return this; } });
  [a] = it;
  note(`${a}`);
});
class Range { to: number; constructor(to: number) { this.to = to; } *[Symbol.iterator]() { try { for (let i = 0; i < this.to; i++) yield i; } finally { note("range"); } } }
attempt("class", () => { [a, b] = new Range(3) as any; note(`${a} ${b}`); });
for (const x of cleans()) { note(`${x}`); break; }
flush("for-of");
