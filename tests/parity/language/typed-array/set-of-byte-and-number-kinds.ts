// `set` of a Buffer, a Uint8Array and a Float32Array is one function: every
// source, offset, conversion and error gives the same answer on the three.
const make: Record<string, () => any> = {
  Buffer: () => Buffer.from([9, 9]),
  Uint8Array: () => new Uint8Array([9, 9]),
  Float32Array: () => new Float32Array([9, 9]),
}
const t = (label: string, f: (a: any) => unknown): void => {
  for (const [name, m] of Object.entries(make)) {
    const a = m()
    let r: string
    try {
      r = String(f(a))
    } catch (e: any) {
      r = `${e.name}: ${e.message}${e.code ? ' ' + e.code : ''}`
    }
    console.log(label, name, r, '|', a.length ? Array.from(a).join() : 'empty')
  }
}
t('too long', (a) => a.set([1, 2, 3]))
t('typed array too long', (a) => a.set(new Uint8Array(3)))
t('offset -1', (a) => a.set([1], -1))
t('offset Infinity', (a) => a.set([1], Infinity))
t('offset -0.5', (a) => a.set([1], -0.5))
t('offset string', (a) => a.set([1], '1'))
t('offset bigint', (a) => a.set([1], 1n))
t('null', (a) => a.set(null))
t('null, offset -1', (a) => a.set(null, -1))
t('undefined', (a) => a.set())
t('number', (a) => a.set(5))
t('true, offset 9', (a) => a.set(true, 9))
t('string', (a) => a.set('12'))
t('string emoji', (a) => a.set('😀'))
t('bigint source', (a) => a.set(new BigInt64Array(1)))
t('bigint source too long', (a) => a.set(new BigInt64Array(3)))
t('bigint source, empty', (a) => a.set(new BigInt64Array(0)))
t('bigint element', (a) => a.set([1n]))
t('bigint element after one', (a) => a.set([1, 1n]))
t('symbol element', (a) => a.set([1, Symbol()]))
t('float source', (a) => a.set(new Float64Array([300.7, -1])))
t('Buffer source', (a) => a.set(Buffer.from([1, 200])))
t('Uint8Array source', (a) => a.set(new Uint8Array([1, 200]).subarray(1), 1))
t('ArrayBuffer source', (a) => a.set(new ArrayBuffer(8)))
t('DataView source', (a) => a.set(new DataView(new ArrayBuffer(2))))
t('array-like', (a) => a.set({ length: 2, 0: 1, get 1() { return '7' } }))
t('length Infinity', (a) => a.set({ length: Infinity, 0: 1 }))
t('order', (a) => {
  const log: string[] = []
  try {
    a.set({ get length() { log.push('length'); return 9 } }, { valueOf() { log.push('offset'); return -1 } })
  } catch (e: any) {
    log.push(e.message)
  }
  return log.join()
})
t('overlap', (a) => {
  a.set(a.subarray(0, 1), 1)
  a.set([7])
  a.set(a.subarray(0, 1), 1)
  return a.join()
})
const over = (a: any, buffer: ArrayBuffer): any =>
  Buffer.isBuffer(a) ? Buffer.from(buffer) : new a.constructor(buffer)
t('detached receiver', (a) => { const b = new ArrayBuffer(8); const x = over(a, b); b.transfer(); return x.set([1]) })
t('detached source', (a) => { const b = new ArrayBuffer(8); const x = over(a, b); b.transfer(); return a.set(x) })
t('detached by offset', (a) => {
  const b = new ArrayBuffer(8)
  return over(a, b).set([1], { valueOf() { b.transfer(); return 0 } })
})
t('shrunk while reading', (a) => {
  const b = new ArrayBuffer(8, { maxByteLength: 8 })
  const x = over(a, b)
  x.set({ length: 2, get 0() { b.resize(a.BYTES_PER_ELEMENT); return 5 }, 1: 6 })
  return b.byteLength / a.BYTES_PER_ELEMENT
})
const shared = new SharedArrayBuffer(4)
t('shared memory', (a) => {
  const x: any = Buffer.isBuffer(a) ? Buffer.from(shared) : new Uint8Array(shared)
  x.set([1, 2, 3, 4])
  x.set(x.subarray(0, 3), 1)
  a.set(x.subarray(2))
  return x.join()
})
