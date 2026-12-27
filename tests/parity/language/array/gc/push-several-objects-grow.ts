// `push(a, b, c)` of fresh objects while arrays grow, under a moving
// collection. Until the push stores them, the arguments alone keep the three
// objects alive. Three things can go wrong:
//
// - a collection inside the push, or in the allocation of a later argument,
//   leaves an argument with an address from before the move;
// - an array that has survived collections takes young objects and the
//   collector is not told, so the next minor collection frees them;
// - a growth moves the storage, and an alias keeps the old one.
//
// The long-lived arrays are filled a little in every round, so most of their
// pushes find room and some grow. Each round also grows new arrays from empty.
declare function gc(): void;

interface Item { id: number; text: string; next: Item | null; }

const LONG_LIVED = 6;
const ROUNDS = 400;

function item(id: number): Item {
  return { id, text: "item-" + id, next: { id: -id, text: "next", next: null } };
}
function wrong(x: Item, id: number): number {
  if (x.id !== id || x.text !== "item-" + id) return 1;
  return x.next === null || x.next.id !== -id || x.next.text !== "next" ? 1 : 0;
}
function pushThree(list: Item[], id: number): number {
  return list.push(item(id), item(id + 1), item(id + 2));
}
function pushMixed(list: any[], id: number): number {
  return list.push(item(id), "text-" + id, id + 0.5);
}
function wrongItems(list: Item[], first: number): number {
  let bad = 0;
  for (let i = 0; i < list.length; i++) bad += wrong(list[i], first + i);
  return bad;
}
function wrongMixed(list: any[]): number {
  let bad = 0;
  for (let i = 0; i < list.length; i += 3) {
    bad += wrong(list[i], i);
    if (list[i + 1] !== "text-" + i || list[i + 2] !== i + 0.5) bad++;
  }
  return bad;
}
// Takes the place of what a collection freed.
let garbage = 0;
function churn(n: number): void {
  for (let i = 0; i < n; i++) garbage += item(i).text.length;
}

const arrays: Item[][] = [];
const aliases: Item[][] = [];
for (let k = 0; k < LONG_LIVED; k++) {
  const list: Item[] = [];
  arrays.push(list);
  aliases.push(list);
}
const mixed: any[] = [];
const mixedAlias = mixed;
// Ages the arrays before the first push where the collector can be called.
for (let i = 0; i < 4; i++) {
  churn(20);
  if (typeof gc === "function") gc();
}

let bad = 0;
let lengths = 0;
const kept: Item[][] = [];
for (let r = 0; r < ROUNDS; r++) {
  for (let k = 0; k < LONG_LIVED; k++) lengths += pushThree(arrays[k], k * 10000 + r * 3);
  lengths += pushMixed(mixed, r * 3);

  const fresh: Item[] = [];
  const freshAlias = fresh;
  for (let id = r; id <= r + (r % 12) * 3; id += 3) {
    lengths += fresh.push(item(id), item(id + 1), item(id + 2));
  }
  churn(10);
  bad += wrongItems(freshAlias, r);
  if (r % 10 === 0) kept.push(fresh);
}
churn(2000);

let count = 0;
for (let k = 0; k < LONG_LIVED; k++) {
  bad += wrongItems(aliases[k], k * 10000);
  if (aliases[k].length !== arrays[k].length) bad++;
  count += arrays[k].length;
}
bad += wrongMixed(mixedAlias);
for (let i = 0; i < kept.length; i++) bad += wrongItems(kept[i], i * 10);
console.log("long-lived", count, "mixed", mixed.length, "kept", kept.length);
console.log("lengths", lengths, "garbage", garbage, "wrong", bad);
