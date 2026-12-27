// An operand of an append that the facts call plain gets no ToPrimitive
// (`lower_string_concat`). `pick` returns a string or an object, so its result
// is no plain operand. Under PERRY_FACTS_SABOTAGE=plainoperand the facts claim
// every operand: the witness must report the object.
// A bound the compiler cannot fold keeps the loop as written.
const RUN = Math.random() < 2 ? 1 : 0;
const boxed: any = { valueOf: () => "v", toString: () => "text" };
function pick(i: number): any {
  return i % 3 === 0 ? boxed : "s" + i;
}
let text = "";
for (let i = 0; i < 6 * RUN; i++) text = text + pick(i) + pick(i + 1);
console.log(text);
