// An argument of `subarray` whose `valueOf` detaches or resizes the buffer, or
// gives the receiver a `constructor`. The length is read before the arguments,
// the species and the bounds of the new view after them.
const show = (label: string, f: () => any): void => {
  try {
    const r = f()
    console.log(label, r.constructor.name, r.length, r.byteOffset, Array.from(r).join())
  } catch (e) {
    console.log(label, (e as Error).name, (e as Error).message)
  }
}
const after = (n: number, run: () => void): any => ({ valueOf: () => (run(), n) })
for (const K of [Uint8Array, Int16Array, Float32Array]) {
  const size = K.BYTES_PER_ELEMENT
  const fresh = (max: number): any => {
    const a = new K(new ArrayBuffer(8 * size, { maxByteLength: max * size }), 0, 8)
    for (let i = 0; i < 8; i++) a[i] = i
    return a
  }
  show('detach in begin', () => { const a = fresh(8); return a.subarray(after(1, () => a.buffer.transfer()), 3) })
  show('detach in end', () => { const a = fresh(8); return a.subarray(0, after(0, () => a.buffer.transfer())) })
  show('shrink, still in range', () => { const a = fresh(8); return a.subarray(1, after(3, () => a.buffer.resize(4 * size))) })
  show('shrink, out of range', () => { const a = fresh(8); return a.subarray(1, after(6, () => a.buffer.resize(4 * size))) })
  show('grow', () => { const a = fresh(16); return a.subarray(after(-2, () => a.buffer.resize(16 * size))) })
  show('tracking', () => {
    const a: any = new K(new ArrayBuffer(4 * size, { maxByteLength: 8 * size }))
    const s = a.subarray(after(1, () => a.buffer.resize(8 * size)))
    a.buffer.resize(6 * size)
    return s
  })
  show('constructor in end', () => {
    const a = fresh(8)
    return a.subarray(2, after(4, () => { a.constructor = Uint8ClampedArray }))
  })
}
