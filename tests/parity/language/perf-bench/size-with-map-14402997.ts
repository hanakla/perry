// perry-test: run-timeout=100
// The size of a program that uses a Map. Its number is a lookup loop.
const map = new Map<number, number>([[1, 2]]);
const start = performance.now();
let sum = 0;
for (let i = 0; i < 1e6; i++) sum += map.get(1)!;
const ns = (performance.now() - start);
console.log(`size_with_map ${Math.max(ns, 0.01).toFixed(2)}`);
if (sum === 1) console.log("unreachable");
