// A later spread copies the unfinished literal into a new one. A collection before it or after it
// tenures one of the two; the values stored later are young, and nothing else holds them.
let sink: any = null;
function collect(rounds: number): number {
  for (let i = 0; i < rounds; i++) sink = { i, a: [i, i + 1, i + 2], s: "garbage " + i };
  return rounds;
}
const fresh = (i: number): any => ({ n: i, list: [i], text: "value " + i });
const check = (r: any, i: number): boolean =>
  r.a.n === i && r.a.list[0] === i && r.b.text === "value " + (i + 1) && r.c === 2.5 && r.x.n === i + 2 && r.keep.n === -i;

const literals: ((o: any, i: number, rounds: number) => any)[] = [
  (o, i, rounds) => ({ a: (collect(rounds), fresh(i)), ...o, b: (collect(rounds), fresh(i + 1)), c: 2.5, x: fresh(i + 2) }),
  (o, i, rounds) => ({ c: 1, ...o, a: fresh(i), ...{ b: (collect(rounds), fresh(i + 1)), c: 2.5 }, x: (collect(rounds), fresh(i + 2)) }),
];
for (const literal of literals) {
  const kept: any[] = [];
  let bad = 0;
  for (let i = 0; i < 60; i++) {
    // Warm evaluations do not collect; every fifth one does, for several nurseries.
    kept.push(literal({ x: fresh(-1), keep: fresh(-i) }, i, i % 5 === 4 ? 60000 : 0));
    collect(200);
  }
  collect(200000);
  kept.forEach((r, i) => { if (!check(r, i)) bad++; });
  console.log(bad, kept.length);
}
