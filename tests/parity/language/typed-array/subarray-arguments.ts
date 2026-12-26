// `subarray` with every form of argument, over owners and views. Nothing here
// replaces a method, a constructor or a species: that would change how the
// method is found for the rest of the program.
const show = (label: string, f: () => unknown): void => {
  try {
    console.log(label, f())
  } catch (e) {
    console.log(label, (e as Error).name, (e as Error).message)
  }
}
const view = (a: any): string =>
  `${a.constructor.name}[${Array.from(a as Iterable<number>).join()}]@${a.byteOffset}+${a.byteLength}`

// The view shares the memory, and its `buffer` is the owner's, on each kind.
const kinds = [
  Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array,
  Float32Array, Float64Array,
]
for (const K of kinds) {
  const a = K.from([0, 1, 2, 3, 4, 5, 6, 7])
  const s = a.subarray(2, 6)
  s[0] = 42
  const read = K.from([1, 2, 3])
  const buffer = read.buffer
  console.log(buffer === read.subarray(1).buffer, buffer === read.subarray(1).subarray(1).buffer)
  console.log(view(s), a[2], s.buffer === a.buffer, view(s.subarray(1, 3)), view(s.subarray(-1)))
}

// Typed sites of a Float32Array and of a Uint8Array enter the runtime by
// different functions.
const floats = Float32Array.from([0, 1, 2, 3, 4, 5, 6, 7])
const bytes = Uint8Array.from([0, 1, 2, 3, 4, 5, 6, 7])
const args: any[] = [
  undefined, null, 0, -0, 1.9, -1.9, -0.5, NaN, Infinity, -Infinity, 100, -100, 2 ** 31, 2 ** 32 + 1,
  -(2 ** 53), '3', '', 'x', true, false, [2], {}, { valueOf: () => 2 },
]
for (const b of args) {
  console.log(args.map((e) => floats.subarray(b, e).join('')).join('|'))
  console.log(args.map((e) => bytes.subarray(b, e).join('')).join('|'))
}
console.log(view(floats.subarray()), view(floats.subarray(3)), view((floats as any).subarray(1, 3, 9)))
show('symbol', () => floats.subarray(Symbol() as any))
show('bigint', () => floats.subarray(1n as any))

// The owner is an ArrayBuffer or a SharedArrayBuffer, and the offsets add up.
const shared = new ArrayBuffer(64)
const over = new Uint16Array(shared, 8, 12)
for (let i = 0; i < 6; i++) over[i] = i + 1
const inner = over.subarray(2, 5)
console.log(view(inner), inner.buffer === shared, new Uint16Array(shared)[6])
const sab = new SharedArrayBuffer(16)
const atomic = new Int32Array(sab).subarray(1, 3)
atomic[0] = 9
console.log(new Int32Array(sab)[1], atomic.buffer === sab, atomic.byteOffset)

// A view out of bounds: the constructor decides what is an error.
const rab = new ArrayBuffer(8, { maxByteLength: 16 })
const fixed = new Uint8Array(rab).subarray(4, 8)
rab.resize(6)
show('out of bounds', () => fixed.subarray(0, 1).length)
show('out of bounds, empty', () => fixed.subarray(0, 0).length)
