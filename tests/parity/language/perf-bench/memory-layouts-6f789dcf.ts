// perry-test: run-timeout=100
// The resident size after spreads of 10,000 sources that each have a layout of their own.
const KINDS = 10000;
const sources: any[] = [];
for (let i = 0; i < KINDS; i++) { const o: any = { id: i }; o["k" + i] = 1; sources.push({ ...o }); }
const before = process.memoryUsage().rss;
const kept: any[] = [];
let sum = 0;
for (let round = 0; round < 5; round++) for (let i = 0; i < KINDS; i++) {
  const a: any = { ...sources[i], z: round }, b: any = { z: round, ...sources[i] };
  if (round === 4) kept.push(a, b);
  sum += a.id + b.z;
}
const after = process.memoryUsage().rss;
if (kept.length !== 2 * KINDS || !sum) console.log("wrong");
console.log("MB before the spreads".padEnd(34) + " " + (before / 1048576).toFixed(2) + " ns");
console.log("MB after the spreads".padEnd(34) + " " + (after / 1048576).toFixed(2) + " ns");
