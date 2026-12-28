// perry-test: run-timeout=100
// The resident size after a reduce that spreads the accumulator 300 times, over and over.
const names = Array.from({ length: 300 }, (_, i) => "key" + i);
let keep: any;
for (let r = 0; r < 600; r++) keep = names.reduce((acc: any, k, i) => ({ ...acc, [k]: i + r }), {});
if (Object.keys(keep).length !== 300) console.log("wrong");
console.log("MB after a reduce of 300 keys".padEnd(34) + " " + (process.memoryUsage().rss / 1048576).toFixed(2) + " ns");
