// A `set` put on `%TypedArray%.prototype` runs for a kind whose calls already
// found the builtin by the unwritten prototypes. It has a program of its own
// because the write ends that short check for every kind.
const TypedArray = Object.getPrototypeOf(Float32Array)
const floats = new Float32Array(4)
floats.set(new Float32Array([1, 2]), 1)
console.log(floats.join())
TypedArray.prototype.set = () => 'patched'
console.log(floats.set(new Float32Array([3])), floats.join())
