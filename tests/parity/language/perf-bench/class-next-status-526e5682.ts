// perry-test: run-timeout=100
// 1: read both values. 1000 + n: threw an error whose message has n characters.
const over = (iterator: any): any => ({ [Symbol.iterator]: () => iterator });
function step(this: any) { this.i = (this.i ?? 0) + 1; return { value: this.i, done: false }; }
class Plain { i = 0; next() { return { value: ++this.i, done: false }; } }
class Rest { i = 0; next(...args: any[]) { this.i += 1 + args.length; return { value: this.i, done: false }; } }
class Call { i = 0; next() { return step.call(this); } }
class RestCall { i = 0; next(...args: any[]) { return step.call(this); } }
class Derived extends Plain { next() { return super.next(); } }
class DerivedRest extends Rest { next() { return super.next(); } }
class Inherits extends Plain {}
class OneParam { i = 0; next(x?: any) { this.i += x === undefined ? 1 : 100; return { value: this.i, done: false }; } }
const report = (name: string, iterator: any): void => {
  let status = 1;
  try { const [a, b] = over(iterator); if (a !== 1 || b !== 2) status = 2; } catch (e) { status = 1000 + (e as Error).message.length; }
  console.log(name.padEnd(28) + status.toFixed(2));
};
report("plain", new Plain());
report("rest", new Rest());
report("call", new Call());
report("rest and call", new RestCall());
report("derived", new Derived());
report("derived rest", new DerivedRest());
report("inherits", new Inherits());
report("one parameter", new OneParam());
