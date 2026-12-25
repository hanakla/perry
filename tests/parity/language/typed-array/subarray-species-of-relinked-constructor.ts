// `Object.setPrototypeOf` on the constructor of a kind that the program has not
// read changes the species of its instances. `%TypedArray%` stays unwritten here:
// a write to it takes every kind off the default species and would hide this case.
const constructors: any = globalThis
const Doubles = constructors['Float' + '64Array']
const doubles = new Float64Array(4)
const clamped = new Uint8ClampedArray(4)
Object.setPrototypeOf(Doubles, { [Symbol.species]: Float32Array })
Object.setPrototypeOf(Uint8ClampedArray, { [Symbol.species]: Int8Array })
console.log(doubles.subarray(0, 2).constructor.name)
console.log(clamped.subarray(0, 2).constructor.name)
console.log(doubles.slice(0, 2).constructor.name)
console.log(clamped.map((byte) => byte).constructor.name)
