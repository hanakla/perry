// An argument of `slice` whose `valueOf` detaches or resizes the buffer, or
// gives the receiver a `constructor`. The length is read before the arguments,
// the species after them, and the source again before the copy.
const show = (label: string, f: () => any): void => {
  try {
    const r = f()
    console.log(label, r.constructor.name, r.length, Array.from(r).join())
  } catch (e) {
    console.log(label, (e as Error).name)
  }
}
const after = (n: number, run: () => void): any => ({ valueOf: () => (run(), n) })
for (const K of [Uint8Array, Int16Array, Float32Array]) {
  const size = K.BYTES_PER_ELEMENT
  const fresh = (tracking: boolean): any => {
    const buffer = new ArrayBuffer(8 * size, { maxByteLength: 8 * size })
    const a = tracking ? new K(buffer) : new K(buffer, 0, 8)
    for (let i = 0; i < 8; i++) a[i] = i + 1
    return a
  }
  show('detach', () => { const a = fresh(false); return a.slice(after(1, () => a.buffer.transfer()), 3) })
  show('detach, empty', () => { const a = fresh(false); return a.slice(after(3, () => a.buffer.transfer()), 3) })
  show('shrink a tracking view', () => { const a = fresh(true); return a.slice(1, after(6, () => a.buffer.resize(4 * size))) })
  show('shrink a fixed view', () => { const a = fresh(false); return a.slice(1, after(6, () => a.buffer.resize(4 * size))) })
  show('constructor', () => { const a = fresh(false); return a.slice(2, after(4, () => { a.constructor = Float64Array })) })
  show('species shrinks', () => {
    const a = fresh(true)
    a.constructor = { get [Symbol.species]() { a.buffer.resize(4 * size); return undefined } }
    return a.slice(2)
  })
  console.log(K.from([1, 2, 3]).slice(5).length, K.from([1, 2, 3]).slice(-2, -1).join())
}
