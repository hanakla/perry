// `length` as a condition: a Number for an array, any value for another object.
const drain = (a: number[]): number => {
  let t = 0;
  while (a.length) t += a.pop()!;
  return t;
};
const some = (a: unknown[]): string => (a.length ? 'some' : 'none');
const not = (a: unknown[]): boolean => !a.length;
const any = (o: { length: any }): boolean => {
  if (o.length) return true;
  return false;
};
console.log(drain([1, 2, 3.5]), drain([]), drain([0, -0]));
console.log(some([]), some([undefined]), some(new Array(3)), not([]), not([0]));
const grown: number[] = [];
const alias = grown;
for (let i = 0; i < 100; i++) grown.push(i);
console.log(some(alias), drain(alias), some(grown), alias.length || 'empty', alias.length && 'full');
class Sub extends Array<number> {}
const sub = new Sub();
console.log(some(sub), sub.push(4), some(sub), drain(sub), some(sub));
console.log(any([]), any([0]), any(''), any('a'), any(new Uint8Array(0)), any(new Uint8Array(2)));
console.log([NaN, 0, -0, '', '0', null, undefined, false, true, 0n, 1n, {}, 1e-300].map((length) => any({ length })).join());
export {};
