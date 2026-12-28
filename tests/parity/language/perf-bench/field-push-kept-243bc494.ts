// perry-test: run-timeout=100
// Prints "<form> <nanoseconds per push>". A constructor that fills its fields.
class One {
  items: number[] = [];
  constructor() {
    for (let i = 0; i < 128; i++) this.items.push(i);
  }
}
let kept: any = null;
function one(): number { const o = new One(); return o.items.length; }
function escaping(): number { const o = new One(); kept = o; return o.items.length; }
function measure(name: string, f: () => number, pushes: number): void {
  let n = 0;
  for (let i = 0; i < 2000; i++) n += f();
  const t = performance.now();
  for (let i = 0; i < 20000; i++) n += f();
  const ns = ((performance.now() - t) * 1e6) / (20000 * pushes);
  if (n !== 22000 * pushes) throw new Error(name + " " + n);
  console.log("field-push-kept: " + name + " " + ns.toFixed(2));
}
measure("one field, kept in variables", one, 128);
measure("one field, object that leaves", escaping, 128);
