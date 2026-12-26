// The elements that a pattern reads from a `Set` outlive the Set, and stay live
// while its defaults allocate.
function churn(): string {
  let seen = 0;
  let last: any = null;
  for (let i = 0; i < 20000; i++) {
    const set = new Set<any>([undefined, `s${i}`, { i }]);
    const [a = [i, i], text, object, d = { i }] = set;
    if (a[1] === i && text === `s${i}` && object.i === i && d.i === i) seen++;
    [last] = new Set([object]);
  }
  return `${seen} ${last.i}`;
}
console.log(churn());
