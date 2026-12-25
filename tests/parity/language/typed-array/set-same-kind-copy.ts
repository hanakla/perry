// `set` from a typed array of the same kind at every form of offset. A number in
// range takes the memmove; any other offset, a source that does not fit and one
// over shared memory take the complete path, errors included.
const source = Float32Array.from([1, 2, 3])
for (const offset of [0, 5, 5.9, -0.5, NaN, undefined, '1', 6, -1, Infinity] as any[]) {
  const target = new Float32Array(8)
  try {
    target.set(source, offset)
    console.log(String(offset), target.join())
  } catch (e) {
    console.log(String(offset), (e as Error).name, (e as Error).message, target.join())
  }
}
const atomic = new Float32Array(new SharedArrayBuffer(8))
atomic[1] = 4
const target = new Float32Array(3)
target.set(atomic, 1)
console.log(target.join())

// The copy keeps the payload of a NaN, quiet or signalling.
const payloads = new Uint32Array([0x7fa00001, 0xffc12345])
const copied = new Float32Array(2)
copied.set(new Float32Array(payloads.buffer))
console.log(new Uint32Array(copied.buffer).join())
