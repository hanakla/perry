// perry-test: run-timeout=100
// Prints "push-several: <form> <nanoseconds per call of push>".
interface P { x: number }
const N = 1000;
const objs: P[] = [], words: string[] = [], mixed: any[] = [];
for (let i = 0; i < N + 4; i++) {
  objs.push({ x: i });
  words.push("a longer word " + i);
  mixed.push(i % 3 === 0 ? i : i % 3 === 1 ? "s" + i : { x: i });
}
const nums: number[] = [], keptO: P[] = [], keptS: string[] = [], keptM: any[] = [];
function measure(name: string, f: () => number): void {
  let n = 0;
  for (let i = 0; i < 200; i++) n += f();
  let best = 1e9;
  for (let r = 0; r < 8; r++) {
    const t = performance.now();
    for (let i = 0; i < 40; i++) n += f();
    best = Math.min(best, ((performance.now() - t) * 1e6) / (40 * N));
  }
  if (n < 0) throw new Error(name);
  console.log("push-several: " + name + " " + best.toFixed(2));
}
measure("numbers, 1 value", () => { nums.length = 0; for (let i = 0; i < N; i++) nums.push(i); return nums.length; });
measure("numbers, 2 values", () => { nums.length = 0; for (let i = 0; i < N; i++) nums.push(i, i); return nums.length; });
measure("numbers, 3 values", () => { nums.length = 0; for (let i = 0; i < N; i++) nums.push(i, i, i); return nums.length; });
measure("numbers, 4 values", () => { nums.length = 0; for (let i = 0; i < N; i++) nums.push(i, i, i, i); return nums.length; });
measure("objects, 1 value", () => { keptO.length = 0; for (let i = 0; i < N; i++) keptO.push(objs[i]); return keptO.length; });
measure("objects, 2 values", () => { keptO.length = 0; for (let i = 0; i < N; i++) keptO.push(objs[i], objs[i + 1]); return keptO.length; });
measure("objects, 3 values", () => { keptO.length = 0; for (let i = 0; i < N; i++) keptO.push(objs[i], objs[i + 1], objs[i + 2]); return keptO.length; });
measure("objects, 4 values", () => { keptO.length = 0; for (let i = 0; i < N; i++) keptO.push(objs[i], objs[i + 1], objs[i + 2], objs[i + 3]); return keptO.length; });
measure("strings, 2 values", () => { keptS.length = 0; for (let i = 0; i < N; i++) keptS.push(words[i], words[i + 1]); return keptS.length; });
measure("strings, 3 values", () => { keptS.length = 0; for (let i = 0; i < N; i++) keptS.push(words[i], words[i + 1], words[i + 2]); return keptS.length; });
measure("strings, 4 values", () => { keptS.length = 0; for (let i = 0; i < N; i++) keptS.push(words[i], words[i + 1], words[i + 2], words[i + 3]); return keptS.length; });
measure("mixed, 2 values", () => { keptM.length = 0; for (let i = 0; i < N; i++) keptM.push(mixed[i], mixed[i + 1]); return keptM.length; });
measure("mixed, 3 values", () => { keptM.length = 0; for (let i = 0; i < N; i++) keptM.push(mixed[i], mixed[i + 1], mixed[i + 2]); return keptM.length; });
measure("mixed, 4 values", () => { keptM.length = 0; for (let i = 0; i < N; i++) keptM.push(mixed[i], mixed[i + 1], mixed[i + 2], mixed[i + 3]); return keptM.length; });
measure("numbers, 3 values, growing", () => { const a: number[] = []; for (let i = 0; i < N; i++) a.push(i, i, i); return a.length; });
measure("objects, 3 values, growing", () => { const a: P[] = []; for (let i = 0; i < N; i++) a.push(objs[i], objs[i + 1], objs[i + 2]); return a.length; });
