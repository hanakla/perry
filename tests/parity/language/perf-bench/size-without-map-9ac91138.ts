// perry-test: run-timeout=100
// The size of a program that uses no Map and no Set. Its number is a plain loop.
const start = performance.now();
let sum = 0;
for (let i = 0; i < 1e6; i++) sum += i & 7;
const ns = (performance.now() - start);
console.log(`size_without_map ${Math.max(ns, 0.01).toFixed(2)}`);
if (sum === 1) console.log("unreachable");
