// perry-test: run-timeout=100
// The way each form of the parity cases takes, from a runtime that counts. mark(n) prints the counts since the last mark.
const probe: any = new Map([[0, 0]]);
const mark = (n: number): void => { try { probe.forEach(n); } catch {} };
const map: any = new Map([[1, "a"], [2, "b"]]);
const set: any = new Set([1, 2]);
let sink = 0;
class NotCallable {}
const holder = { tag: "h", method(this: any, v: unknown) { sink += this ? 1 : 2; } };
const bound = ((a: number, b: number) => { sink += a; }).bind(null, 1);
const forms: ((c: any) => void)[] = [
  (c) => c.forEach((v: unknown) => { sink++; }),
  (c) => c.forEach(function (this: any, v: unknown, k: unknown, self: unknown) { sink += this.n; }, { n: 1 }),
  (c) => c.forEach(function (this: any, v: unknown, k: unknown, self: unknown) { sink += this === undefined ? 1 : 0; }),
  (c) => c.forEach((...args: unknown[]) => { sink += args.length; }),
  (c) => c.forEach(function () { sink += arguments.length; }),
  (c) => c.forEach((v: unknown, k: unknown, self: unknown, extra: unknown) => { sink += extra === undefined ? 1 : 0; }),
  (c) => c.forEach(async function (this: any, v: unknown) { sink += this.n; await null; }, { n: 1 }),
  (c) => c.forEach(bound),
  (c) => c.forEach(holder.method),
  (c) => c.forEach(holder.method, { tag: "given" }),
  (c) => c.forEach(new Proxy((v: unknown) => { sink++; }, {})),
  (c) => { const pushed: unknown[] = []; c.forEach(pushed.push, pushed); sink += pushed.length; },
  (c) => c.forEach(Math.abs),
  (c) => { try { c.forEach(NotCallable); } catch { sink++; } },
];
mark(999);
forms.forEach((form, i) => { form(map); mark(100 + i); form(set); mark(200 + i); });
const ownMap: any = new Map(); ownMap.set(ownMap, ownMap.forEach);
try { ownMap.forEach(ownMap.forEach, ownMap); } catch { sink++; }
mark(120);
const ownSet: any = new Set(); ownSet.add(ownSet.forEach);
try { ownSet.forEach(ownSet.forEach, ownSet); } catch { sink++; }
mark(220);
// The last loop of map-foreach-callbacks.ts, once for each kind: five outer entries, and an inner walk in each.
const walker = { tag: "own", visit(this: any, _: unknown, key: number, self: any): void { this.count += key; self.delete(key); self.forEach(() => {}); } };
for (const [i, make] of [() => new Map([[1, {}], [2, {}], [3, {}], [4, {}], [5, {}]]), () => new Set([1, 2, 3, 4, 5])].entries()) {
  (make() as any).forEach(walker.visit, { count: 0, tag: "" });
  mark(121 + 100 * i);
}
console.log("sink", sink);
