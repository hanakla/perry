// A `pop` of the program's own runs for every binding, also on an empty
// array: from a class, and put on a prototype or on the array under a name
// that only the running program knows.
class Loud extends Array<number> { override pop(): any { return 'method'; } }
class Late extends Array<number> {}
const name = ['p', 'o', 'p'].join('');
let target: number[] = [];
const popParam = (a: number[]): unknown => a.pop();
const popModule = (a: number[]): unknown => { target = a; return target.pop(); };
function popCaptured(a: number[]): unknown {
  const l: number[] = a;
  const take = (): unknown => l.pop();
  return take();
}
function check(what: string, make: () => number[]): void {
  for (const pop of [popParam, popModule, popCaptured]) {
    const a = make();
    console.log(what, pop(a), a.length);
  }
}
const own = (a: number[]): number[] => Object.assign(a, { [name]: () => 'own' });

check('before', () => Late.from([1, 2]) as number[]);
(Late.prototype as any)[name] = () => 'prototype';
check('prototype', () => Late.from([1, 2]) as number[]);
check('prototype, empty', () => new Late());
check('method', () => Loud.from([1, 2]) as number[]);
check('method, empty', () => new Loud());
check('own', () => own([1, 2]));
check('own, empty', () => own([]));
check('replaced prototype', () => Object.setPrototypeOf([1, 2], { [name]: () => 'replaced' }));
check('plain', () => [1, 2]);
export {};
