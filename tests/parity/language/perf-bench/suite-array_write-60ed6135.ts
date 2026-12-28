// perry-test: run-timeout=100
// Benchmark: Array write performance
// Measures sequential array write with bounds checking
const SIZE = 10000000;
const arr: number[] = [];
for (let i = 0; i < SIZE; i++) {
    arr[i] = 0;
}

const start = performance.now();
for (let i = 0; i < arr.length; i++) {
    arr[i] = i;
}
const elapsed = performance.now() - start;

console.log("array_write", elapsed.toFixed(3), "ms");
console.log("checksum:" + arr[SIZE - 1]);
