// `Object.setPrototypeOf` on the constructor of a kind that the program has not
// read changes the species of its instances. `%TypedArray%` stays unwritten here:
// a write to it takes every kind off the default species and would hide this case.
const constructors: any = globalThis
const [Doubles, Bytes] = ['Float' + '64Array', 'Uint' + '8ClampedArray'].map((name) => constructors[name])
const doubles = new Float64Array(4)
const clamped = new Uint8ClampedArray(4)
const shorts = new Int16Array(4)
Object.setPrototypeOf(Doubles, { [Symbol.species]: BigInt64Array })
Object.setPrototypeOf(Bytes, { [Symbol.species]: Int8Array })
Object.setPrototypeOf(Int16Array, { [Symbol.species]: Uint16Array })
try {
  console.log(doubles.subarray(0, 2).constructor.name)
} catch (error) {
  console.log((error as Error).name)
}
console.log(clamped.subarray(0, 2).constructor.name)
console.log(shorts.subarray(0, 2).constructor.name)
