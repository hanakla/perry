// The body of the generator collects while a pattern waits for its element. The
// pattern then still has to find the generator, wherever the collection moved it.
type Box = { value: number; more: number[] };
const box = (value: number): Box => ({ value, more: [value, value + 1] });
function churn(count: number): number {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += box(i).more.length;
  return sum;
}
function* allocates(id: number): Generator<Box> {
  churn(200);
  yield box(id);
  churn(200);
  yield box(id + 1);
}
function* delegates(id: number): Generator<Box> { yield* allocates(id); }
function* overObjects(id: number): Generator<Box> {
  yield* { [Symbol.iterator]: () => ({ next: () => { churn(100); return { value: box(id), done: false }; }, return: () => ({ done: true }) }) } as any;
}
function* guarded(id: number): Generator<Box> { try { yield* allocates(id); } finally { churn(100); } }

const rounds = 2000;
function assigned(): number {
  let only: any;
  let sum = 0;
  for (let i = 0; i < rounds; i++) { [only] = allocates(i); sum += only.value + only.more[1]; }
  return sum;
}
function declared(): number {
  let sum = 0;
  for (let i = 0; i < rounds; i++) { const [only] = delegates(i); sum += only.value; }
  return sum;
}
function closed(): number {
  let only: any;
  let sum = 0;
  for (let i = 0; i < rounds; i++) { [only] = guarded(i); sum += only.value; }
  return sum;
}
function two(): number {
  let sum = 0;
  for (let i = 0; i < rounds; i++) { const [a, b, ...rest] = allocates(i); sum += a.value + b.more[0] + rest.length; }
  return sum;
}
console.log("assigned", assigned());
console.log("declared", declared());
console.log("closed", closed());
console.log("two", two());
let only: any;
let sum = 0;
for (let i = 0; i < rounds; i++) { [only] = overObjects(i); sum += only.value; }
console.log("top level", sum);
function* inside(): Generator<number> {
  let held: any;
  for (let i = 0; i < 200; i++) { [held] = allocates(i); yield held.value; }
}
let total = 0;
for (const value of inside()) total += value;
console.log("inside a generator", total);
(async () => {
  let held: any;
  for (let i = 0; i < 200; i++) { [held] = allocates(i); await null; total += held.more[0]; }
  console.log("inside an async function", total);
})();
