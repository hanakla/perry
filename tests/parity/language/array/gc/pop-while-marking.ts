// An object popped from an old array while a full collection marks, and kept
// by an object the mark has already scanned, stays alive.
//
// A collection that marks in steps keeps what was reachable when it began, so
// a store that drops a reference from an old object logs the word. `pop` is
// such a store. The marking goes by distance from the roots: the cells are
// near, the stacks hang at the end of a long chain. While the mark walks the
// chain, every cell is scanned and no stack is, so an Item that moves from a
// stack into a cell is kept by the log of the `pop` alone. Without it the
// sweep frees the Item, and the next Items take its place.
//
// No setting is needed. A program that is about to wait opens the next full
// collection ahead of its threshold and marks while it waits, a slice at a
// time: each round allocates a burst of buffers, then pops between short
// timers.
const TRIALS = 4;
const CHAIN = 400000;
const STACKS = 8000;
const ROUNDS = 6;
const WAITS = 12;
const MOVES = 100;
const BURST = 400;

class Item {
  a: number;
  b: number;
  constructor(id: number) { this.a = id; this.b = id * 3 + 1; }
}
class Stack {
  items: Item[] = [];
  take(): Item | undefined { return this.items.pop(); }
  give(x: Item): void { this.items.push(x); }
}
class Cell { held: Item | null = null; }
class Link { next: Link | null = null; stacks: Stack[] | null = null; }

const cells: Cell[] = [];
function buildChain(): Link {
  const last = new Link();
  last.stacks = [];
  for (let i = 0; i < STACKS; i++) {
    last.stacks.push(new Stack());
    cells.push(new Cell());
  }
  let first = last;
  for (let i = 0; i < CHAIN; i++) {
    const link = new Link();
    link.next = first;
    first = link;
  }
  return first;
}
const chain = buildChain();
// No variable keeps the stacks: that would bring them near.
function stacksOf(first: Link): Stack[] {
  let link = first;
  while (link.next !== null) link = link.next;
  return link.stacks!;
}

// Buffers of this size are born old, so the old generation grows by a burst.
let sum = 0;
function burst(round: number): void {
  for (let i = 0; i < BURST; i++) {
    const bytes = new Uint8Array(20000);
    bytes[i] = round + 1;
    sum += bytes[i];
  }
}
// Ages what is alive into the old generation. The Items that survive one by
// one are copied into the places a sweep has freed.
let survivors: Item[] = [];
function churn(): void {
  survivors = [];
  for (let i = 0; i < 1600000; i++) {
    const x = new Item(-1 - i);
    if (i % 8 === 0) survivors.push(x);
  }
}
const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

function fill(): void {
  const stacks = stacksOf(chain);
  for (let i = 0; i < STACKS; i++) {
    cells[i].held = null;
    while (stacks[i].items.length) stacks[i].take();
    stacks[i].give(new Item(i));
  }
}
// The Item lives in no variable once this returns.
function popInto(from: Stack, to: Cell): void {
  const x = from.take();
  if (x !== undefined) to.held = x;
}
function move(start: number): void {
  const stacks = stacksOf(chain);
  const end = Math.min(start + MOVES, STACKS);
  for (let i = start; i < end; i++) popInto(stacks[i], cells[i]);
}

let lost = 0;
let moved = 0;
function check(): void {
  for (let i = 0; i < STACKS; i++) {
    const x = cells[i].held;
    if (x === null) continue;
    moved++;
    if (x.a !== i || x.b !== i * 3 + 1) lost++;
  }
}
async function main(): Promise<void> {
  for (let trial = 0; trial < TRIALS; trial++) {
    fill();
    churn();
    let next = 0;
    for (let round = 0; round < ROUNDS; round++) {
      burst(round);
      for (let w = 0; w < WAITS; w++) {
        // The collector marks inside this wait.
        await wait(5);
        move(next);
        next += MOVES;
      }
    }
    churn();
    check();
  }
  console.log('moved', moved, 'lost', lost, survivors.length, sum);
}
main();
export {};
