// perry-test: run-timeout=100
// Benchmark: Array read performance
// Measures sequential array read with accumulation
const SIZE = 10000000;
const arr: number[] = [];
for (let i = 0; i < SIZE; i++) {
    arr[i] = i;
}

let sum = 0;
const start = performance.now();
for (let i = 0; i < arr.length; i++) {
    sum = sum + arr[i];
}
const elapsed = performance.now() - start;

console.log("array_read", elapsed.toFixed(3), "ms");
console.log("sum:" + sum);
