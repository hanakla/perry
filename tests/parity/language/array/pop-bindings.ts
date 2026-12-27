// `pop` on an array held by a parameter, a module variable and a captured
// variable. The removal runs inline there, for an empty array too, and the
// receivers below must leave it: a frozen or sealed array, a read-only
// `length`, an accessor, a hole, a Proxy.
const log = (name: string, ...rest: unknown[]): void => console.log(name + ':', JSON.stringify(rest));
let target: number[] = [];
const popParam = (a: number[]): unknown => a.pop();
const popModule = (a: number[]): unknown => { target = a; return target.pop(); };
function popCaptured(a: number[]): unknown {
  const l: number[] = a;
  const take = (): unknown => l.pop();
  return take();
}
class Plain extends Array<number> {}
const fixed = (a: number[]): number[] => Object.defineProperty(a, 'length', { writable: false });
const frozen = (a: number[]): number[] => Object.freeze(a) as unknown as number[];
const inheriting = (a: number[]): number[] => Object.setPrototypeOf(a, Object.create(Array.prototype, { 2: { value: 'inherited' } }));

const receivers: [string, () => number[]][] = [
  ['plain', () => [1, 2]],
  ['subclass', () => Plain.from([1, 2]) as number[]],
  ['hole', () => [1, 2, ,] as number[]],
  ['inherited element', () => inheriting([1, 2, ,] as number[])],
  ['frozen', () => frozen([1, 2])],
  ['sealed', () => Object.seal([1, 2])],
  ['not extensible', () => Object.preventExtensions([1, 2])],
  ['fixed length', () => fixed([1, 2])],
  ['fixed element', () => Object.defineProperty([1, 2], 1, { configurable: false })],
  ['getter', () => Object.defineProperty([1, 2], 1, { get(this: number[]) { return this.length * 10; }, configurable: true })],
  // An empty receiver still performs Set(obj, "length", 0, true).
  ['empty', () => []],
  ['empty subclass', () => new Plain()],
  ['empty frozen', () => frozen([])],
  ['empty sealed', () => Object.seal([])],
  ['empty not extensible', () => Object.preventExtensions([])],
  ['empty fixed length', () => fixed([])],
  ['empty frozen subclass', () => frozen(new Plain())],
  ['empty fixed subclass', () => fixed(new Plain())],
];
for (const [name, make] of receivers) {
  for (const [where, pop] of [['parameter', popParam], ['module', popModule], ['captured', popCaptured]] as const) {
    const a = make();
    let r: unknown;
    try { r = pop(a) ?? 'none'; } catch (e) { r = (e as Error).constructor.name; }
    log(name + ' ' + where, r, a.length, Object.keys(a));
  }
}

// --- a popped slot is empty for the next push, and the next pop ---
const stack: unknown[] = [];
for (let round = 0; round < 3; round++) {
  for (let i = 0; i < 20; i++) stack.push(i % 3 ? i + round : { i });
  let t = 0;
  while (stack.length > 5) { const v = stack.pop(); t += typeof v === 'number' ? v : (v as { i: number }).i; }
  log('drained', t, stack.length, 5 in stack, stack[5]);
}

// --- a Proxy sees every step ---
for (const a of [[1], []] as number[][]) {
  const seen: string[] = [];
  const p = new Proxy(a, {
    get(o, k, r) { seen.push('get ' + String(k)); return Reflect.get(o, k, r); },
    set(o, k, v, r) { seen.push('set ' + String(k)); return Reflect.set(o, k, v, r); },
    deleteProperty(o, k) { seen.push('delete ' + String(k)); return Reflect.deleteProperty(o, k); },
    defineProperty(o, k, d) { seen.push('define ' + String(k)); return Reflect.defineProperty(o, k, d); },
  });
  log('proxy', popParam(p) ?? 'none', seen);
}
export {};
