// A replaced `%TypedArray%.prototype.subarray` is what a call on a byte-sized
// kind runs, as on every other kind: a site that knows the receiver is one must
// read the prototype. A call whose argument replaces the method still runs the
// one it read before the argument.
const TypedArray = Object.getPrototypeOf(Int8Array)
const builtin = TypedArray.prototype.subarray
const bytes = new Uint8Array(4)
const clamped = new Uint8ClampedArray(4)
const floats = new Float32Array(4)
const untyped: any = bytes
console.log(bytes.subarray(1).length, clamped.subarray(1, 3).length, untyped.subarray(-1).length)

const replaceLate = (): number => {
  TypedArray.prototype.subarray = () => 'late'
  return 1
}
console.log(bytes.subarray(replaceLate()).length)

TypedArray.prototype.subarray = () => 'patched'
console.log(bytes.subarray(1), clamped.subarray(1), floats.subarray(1), untyped.subarray(1))
console.log(new Uint8Array(2).subarray(1))

TypedArray.prototype.subarray = builtin
console.log(bytes.subarray(1).length, clamped.subarray(1).length)
