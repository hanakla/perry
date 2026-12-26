// A string built in a loop from pieces of every kind. It grows in place while
// one binding owns it, so every other holder must keep the text it has read.
function build(count: number, piece: (i: number) => any): string {
  let s = "";
  for (let i = 0; i < count; i++) s = s + "[" + piece(i) + "]";
  return s;
}
const digest = (s: string): string => {
  let hash = 0;
  for (let i = 0; i < s.length; i++) hash = (hash * 31 + s.charCodeAt(i)) | 0;
  return `${s.length} ${hash} ${s.slice(-24)}`;
};
const pieces: [string, (i: number) => any][] = [
  ["number", (i) => i],
  ["fraction", (i) => i / 7],
  ["string", (i) => "name" + i],
  ["short", (i) => "ab"[i % 2]],
  ["wide", (i) => "日本" + i + "😀"],
  ["mixed", (i) => [i, "x" + i, null, undefined, i % 3 === 0, BigInt(i), ""][i % 7]],
];
for (const [name, piece] of pieces) {
  for (const count of [0, 1, 2, 3, 20, 3000]) console.log(name, count, digest(build(count, piece)));
}

function holders(count: number): string[] {
  const kept: string[] = [];
  let s = "start";
  for (let i = 0; i < count; i++) {
    const before = s;
    s = s + "[" + i + "]";
    if (i % 100 === 0) kept.push(before, s);
    if (before === s || !s.startsWith(before)) kept.push("changed");
  }
  return kept;
}
console.log(holders(1000).map((s) => s.length).join(), digest(holders(1000).join("")));

function own(count: number): string {
  let s = "ab";
  for (let i = 0; i < count; i++) s = s + "," + s;
  return s;
}
console.log(digest(own(Number("9"))));

function halves(count: number): string {
  let s = "";
  for (let i = 0; i < count; i++) {
    s = s + "\ud83d";
    s = s + "\ude00" + ".";
  }
  return s;
}
console.log(digest(halves(500)), halves(3));

function captured(): (piece: any) => string {
  let s = "";
  return (piece) => {
    for (let i = 0; i < Number("2"); i++) s = s + piece + ";";
    return s;
  };
}
const add = captured();
const first = add("a long enough piece");
const second = add(1.5);
console.log(first, second, first);
