// perry-test: run-timeout=100
// where the time of `list.push(...objects)` goes: each row changes one condition of the row above it
const N = 2000; let sink = 0;
const o = { v: 1 };
const nums: number[][] = [], objs: any[][] = [], copied: any[][] = [], strs: any[][] = [];
for (let i = 0; i < N; i++) {
  nums.push([i, i + 1, i + 2]); objs.push([{ i }, { i }, o]); strs.push(["first string " + i, "second string " + i, "third string " + i]);
}
for (let i = 0; i < N; i++) copied.push([...objs[i]]);
const oneNum = [1, 2, 3], oneObj: any[] = [...objs[7]];
const oldNums: number[] = [], oldObjs: any[] = [], oldCopied: any[] = [], oldStrs: any[] = [], oldOneNum: number[] = [], oldOneObj: any[] = [], oldMixedNums: any[] = [], oldMixedObjs: any[] = [];
const fill = (list: any[], sources: any[][], keep: number) => { list.length = keep; for (let i = 0; i < N; i++) list.push(...sources[i]); return list.length; };
const cases: [string, () => number][] = [
  ["numbers, old list", () => { oldNums.length = 0; for (let i = 0; i < N; i++) oldNums.push(...nums[i]); return oldNums.length; }],
  ["objects, old list", () => { oldObjs.length = 0; for (let i = 0; i < N; i++) oldObjs.push(...objs[i]); return oldObjs.length; }],
  ["objects, sources that claim pointers, old list", () => { oldCopied.length = 0; for (let i = 0; i < N; i++) oldCopied.push(...copied[i]); return oldCopied.length; }],
  ["strings, old list", () => { oldStrs.length = 0; for (let i = 0; i < N; i++) oldStrs.push(...strs[i]); return oldStrs.length; }],
  ["one source of numbers, old list", () => { oldOneNum.length = 0; for (let i = 0; i < N; i++) oldOneNum.push(...oneNum); return oldOneNum.length; }],
  ["one source of objects, old list", () => { oldOneObj.length = 0; for (let i = 0; i < N; i++) oldOneObj.push(...oneObj); return oldOneObj.length; }],
  ["numbers, old list that holds an object", () => { oldMixedNums.length = 0; oldMixedNums.push(1, o); for (let i = 0; i < N; i++) oldMixedNums.push(...nums[i]); return oldMixedNums.length; }],
  ["objects, old list that holds a number", () => { oldMixedObjs.length = 0; oldMixedObjs.push(1, o); for (let i = 0; i < N; i++) oldMixedObjs.push(...objs[i]); return oldMixedObjs.length; }],
  ["numbers, 20 new lists of 300", () => { let t = 0; for (let k = 0; k < 20; k++) { const l: number[] = []; for (let i = 0; i < 100; i++) l.push(...nums[k * 100 + i]); t += l.length; } return t; }],
  ["objects, 20 new lists of 300", () => { let t = 0; for (let k = 0; k < 20; k++) { const l: any[] = []; for (let i = 0; i < 100; i++) l.push(...objs[k * 100 + i]); t += l.length; } return t; }],
  ["objects that claim, 20 new lists of 300", () => { let t = 0; for (let k = 0; k < 20; k++) { const l: any[] = []; for (let i = 0; i < 100; i++) l.push(...copied[k * 100 + i]); t += l.length; } return t; }],
  ["read three objects", () => { let t = 0; for (let i = 0; i < N; i++) { const a = objs[i]; if (a[0] !== o) t++; if (a[1] !== o) t++; if (a[2] !== o) t++; } return t; }],
];
// The lists and the sources grow old before anything is measured.
for (const [, f] of cases) sink += f();
for (let i = 0; i < 4000000; i++) { const t = { i, j: i }; sink += t.j & 1; if (i % 1000 === 0) oldObjs[0] = t; }
let garbage: any[] = []; for (let i = 0; i < 600000; i++) { garbage.push({ i, a: [i] }); if (garbage.length === 1000) garbage = []; }
for (const [name, f] of cases) { for (let i = 0; i < 60; i++) sink += f(); let b = 1e9; for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 20; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); } console.log(name + "\t" + b.toFixed(1)); }
// The part of a round that empties the list, per push.
for (const [name, list, sources] of [["emptying the list of numbers", oldNums, nums], ["emptying the list of objects", oldObjs, objs]] as [string, any[], any[][]][]) {
  let b = 1e9; for (let r = 0; r < 12; r++) { let t = 0; for (let i = 0; i < 20; i++) { sink += fill(list, sources, 0); const s = performance.now(); list.length = 0; t += performance.now() - s; } b = Math.min(b, t / 20 * 1e6 / N); }
  console.log(name + "\t" + b.toFixed(1));
}
if (sink === 0.5) console.log(sink);
