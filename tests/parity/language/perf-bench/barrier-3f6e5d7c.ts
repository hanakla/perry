// perry-test: run-timeout=100
// Stores into and reads from arrays that survived collections. Each row changes one condition of a row above it.
const N = 2000; let sink = 0;
class Holder { a: any = null; }
const holders: Holder[] = [], olds: any[] = [], slots: any[] = [], words: any[] = [], nums: any[] = [], typed: Holder[] = [], typedSlots: Holder[] = [], triples: any[][] = [], numTriples: number[][] = [];
const one = { v: 1 };
const recorded: any[] = [];
for (let i = 0; i < N; i++) {
  holders.push(new Holder()); olds.push({ i }); slots.push(null); recorded.push(null); words.push("a string of some length " + i); nums.push(i);
  typed.push(new Holder()); typedSlots.push(typed[i]); triples.push([{ i }, { i }, one]); numTriples.push([i, i + 1, i + 2]);
}
function storeOldObject() { for (let i = 0; i < N; i++) slots[i] = olds[i]; return N; }
function storeOneOldObject() { for (let i = 0; i < N; i++) slots[i] = one; return N; }
function storeOldString() { for (let i = 0; i < N; i++) slots[i] = words[i]; return N; }
function storeNumber() { for (let i = 0; i < N; i++) slots[i] = i; return N; }
function storeNewObject() { for (let i = 0; i < N; i++) slots[i] = { i }; return N; }
function storeNewObjectIntoOneElement() { for (let i = 0; i < N; i++) slots[7] = { i }; return N; }
function storeOldObjectIntoRecordedElements() { for (let i = 0; i < N; i++) recorded[i] = olds[i]; return N; }
function recordElements() { for (let i = 0; i < N; i++) recorded[i] = { i }; return N; }
function storeNewObjectIntoField() { for (let i = 0; i < N; i++) holders[i].a = { i }; return N; }
function storeIntoNewArray() { const fresh: any[] = new Array(N); for (let i = 0; i < N; i++) fresh[i] = olds[i]; return fresh.length; }
function newArrayOnly() { const fresh: any[] = new Array(N); return fresh.length; }
function storeThroughParameters(to: any[], from: any[]) { for (let i = 0; i < N; i++) to[i] = from[i]; return N; }
function storeTyped() { for (let i = 0; i < N; i++) typedSlots[i] = typed[i]; return N; }
function storeField() { for (let i = 0; i < N; i++) holders[i].a = olds[i]; return N; }
function readOne() { let t = 0; for (let i = 0; i < N; i++) if (olds[i] !== one) t++; return t; }
function readOneTyped() { let t = 0; for (let i = 0; i < N; i++) if (typed[i] !== one) t++; return t; }
function readThroughParameter(from: any[]) { let t = 0; for (let i = 0; i < N; i++) if (from[i] !== one) t++; return t; }
function readInner() { let t = 0; for (let i = 0; i < N; i++) { const a = triples[i]; if (a !== one) t++; } return t; }
function readThree() { let t = 0; for (let i = 0; i < N; i++) { const a = triples[i]; if (a[0] !== one) t++; if (a[1] !== one) t++; if (a[2] !== one) t++; } return t; }
function readThreeNumbers() { let t = 0; for (let i = 0; i < N; i++) { const a = numTriples[i]; if (a[0] !== 1) t++; if (a[1] !== 1) t++; if (a[2] !== 1) t++; } return t; }
function readThreeOfOne() { let t = 0; const a = triples[7]; for (let i = 0; i < N; i++) { if (a[0] !== one) t++; if (a[1] !== one) t++; if (a[2] !== one) t++; } return t; }
function countOnly() { let t = 0; for (let i = 0; i < N; i++) if (i !== 7) t++; return t; }
const cases: [string, () => number][] = [
  ["store: an old object into an old array", storeOldObject],
  ["store: the same old object into an old array", storeOneOldObject],
  ["store: an old string into an old array", storeOldString],
  ["store: a number into an old array", storeNumber],
  ["store: a new object into an old array", storeNewObject],
  ["store: a new object into one element of an old array", storeNewObjectIntoOneElement],
  ["store: a new object into each element, then an old object into each", () => recordElements() + storeOldObjectIntoRecordedElements()],
  ["store: a new object into each element", recordElements],
  ["store: a new object into a field of an old object", storeNewObjectIntoField],
  ["store: an old object into a new array", storeIntoNewArray],
  ["store: the new array alone", newArrayOnly],
  ["store: an old object into an old array, both parameters", () => storeThroughParameters(slots, olds)],
  ["store: an old object into an old array of a class", storeTyped],
  ["store: an old object into a field of an old object", storeField],
  ["read: one element", readOne],
  ["read: one element of an array of a class", readOneTyped],
  ["read: one element of a parameter", () => readThroughParameter(olds)],
  ["read: the inner array alone", readInner],
  ["read: three elements of each inner array", readThree],
  ["read: three numbers of each inner array", readThreeNumbers],
  ["read: three elements of one inner array", readThreeOfOne],
  ["read: the loop alone", countOnly],
];
// The arrays grow old before anything is measured.
for (const [, f] of cases) sink += f();
let garbage: any[] = []; for (let i = 0; i < 900000; i++) { garbage.push({ i, a: [i] }); if (garbage.length === 1000) garbage = []; }
for (const [name, f] of cases) { for (let i = 0; i < 60; i++) sink += f(); let b = 1e9; for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 20; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); } console.log(name + "\t" + b.toFixed(1)); }
if (sink === 0.5) console.log(sink, garbage.length);
