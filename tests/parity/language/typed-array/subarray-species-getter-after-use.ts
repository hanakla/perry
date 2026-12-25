// A getter put on `%TypedArray%[Symbol.species]` runs for a kind whose `subarray`
// already took the short path. It has a program of its own because the write ends
// that path for every kind. The other kind's `constructor` is replaced because
// Node reads the getter only once a `constructor` was written.
const floats = new Float32Array(8)
console.log(floats.subarray(6).length, floats.subarray(1, 4).length)
Object.defineProperty(Uint32Array.prototype, 'constructor', { value: Int32Array, configurable: true })
Object.defineProperty(Object.getPrototypeOf(Float32Array), Symbol.species, {
  get() {
    console.log('species read')
    return this
  },
  configurable: true,
})
console.log(floats.subarray(6).length)
