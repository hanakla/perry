// perry-test: run-timeout=100
// Benchmark: Nested loop performance
// Measures cache behavior and loop optimization
const SIZE = 3000;
const arr: number[] = [];
for (let i = 0; i < SIZE; i++) {
    arr[i] = i;
}

let sum = 0;
const start = performance.now();
for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length; j++) {
        sum = sum + arr[i] + arr[j];
    }
}
const elapsed = performance.now() - start;

console.log("nested_loops", elapsed.toFixed(3), "ms");
console.log("sum:" + sum);
