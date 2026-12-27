// The conversion of an operand of `s = s + a + b` allocates in a loop. A
// collection there moves the string on the left and the operands that are
// converted already.
const count = Number("40");
let kept: any[] = [];
const allocates = (name: string): any => ({
  valueOf() {
    kept = [];
    for (let i = 0; i < count; i++) kept.push({ i, text: name + i });
    return `${name}-value-${kept.length}`;
  },
});

// No operand can observe the conversion of the one before it.
function locals(a: any, b: any, rounds: number): string {
  let s = "a string on the heap";
  for (let i = 0; i < rounds; i++) s = s + a + b;
  return s;
}

// `last` is a module binding, which the conversions could write.
let last: any = "|";
function observed(a: any, b: any, rounds: number): string {
  let s = "a string on the heap";
  for (let i = 0; i < rounds; i++) s = s + a + b + last;
  return s;
}

const pair = "first-value-40second-value-40";
let wrong = 0;
for (let i = 0; i < 20; i++) {
  const a = allocates("first");
  const b = allocates("second");
  if (locals(a, b, 30) !== "a string on the heap" + pair.repeat(30)) wrong++;
  if (observed(a, b, 30) !== "a string on the heap" + (pair + "|").repeat(30)) wrong++;
}
console.log("wrong strings", wrong);
