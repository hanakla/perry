// A collection between the copy and a later value tenures the unfinished literal; the values
// stored after it are young, and nothing else holds them.
let sink: any = null;
function collect(rounds: number): number {
  for (let i = 0; i < rounds; i++) sink = { i, a: [i, i + 1, i + 2], s: "garbage " + i };
  return rounds;
}
const fresh = (i: number): any => ({ n: i, list: [i], text: "value " + i });
const check = (r: any, i: number): boolean =>
  r.a.n === i && r.a.list[0] === i && r.b.text === "value " + (i + 1) && r.c === 2.5 && r.x.n === i + 2 && r.keep.n === -i;

const literal = (o: any, i: number, rounds: number): any =>
  ({ ...o, a: (collect(rounds), fresh(i)), b: fresh(i + 1), c: (collect(rounds), 2.5), x: fresh(i + 2) });
const kept: any[] = [];
let bad = 0;
for (let i = 0; i < 60; i++) {
  // Warm evaluations do not collect; every fifth one does, for several nurseries.
  kept.push(literal({ x: fresh(-1), keep: fresh(-i) }, i, i % 5 === 4 ? 60000 : 0));
  collect(200);
}
collect(200000);
kept.forEach((r, i) => { if (!check(r, i)) bad++; });
// A number replaces a copied pointer.
const numbers = [0, 1, 2, 3, 4, 5].map((i) => ({ ...{ x: fresh(i), y: i }, x: i + collect(i > 3 ? 60000 : 0) * 0 }));
collect(60000);
console.log(bad, kept.length, JSON.stringify(numbers));
