// perry-test: run-timeout=100
// Float32Array and Uint8Array have been read.
if (Float32Array.prototype.constructor !== Float32Array || Uint8Array.prototype.constructor !== Uint8Array) throw new Error()
const time = (name: string, fn: () => number) => {
  let start = performance.now()
  let sink = fn()
  console.log(`${name}, first call`.padEnd(30), ((performance.now() - start) * 1e6).toFixed(0), 'ns')
  for (let i = 0; i < 20000; i++) sink += fn()
  let best = Infinity
  for (let r = 0; r < 20; r++) {
    start = performance.now()
    for (let i = 0; i < 10000; i++) sink += fn()
    best = Math.min(best, (performance.now() - start) / 10000)
  }
  console.log(name.padEnd(30), (best * 1e6).toFixed(2), 'ns')
  if (sink === -1) console.log('')
}
const f32 = new Float32Array(8), u8 = new Uint8Array(8)
time('f32 subarray', () => f32.subarray(1, 5).length)
time('f32 slice', () => f32.slice(1, 5).length)
time('f32 map', () => f32.map((v) => v + 1).length)
time('f32 filter', () => f32.filter((v) => v === 0).length)
time('u8 subarray', () => u8.subarray(1, 5).length)
time('u8 slice', () => u8.slice(1, 5).length)
time('u8 map', () => u8.map((v) => v + 1).length)
time('u8 filter', () => u8.filter((v) => v === 0).length)
// main misses this write as long as nothing has read the kinds: its two names say which state was measured.
Object.defineProperty(Object.getPrototypeOf(Int32Array), Symbol.species, { value: Uint16Array })
const last = [f32.subarray(0, 2), u8.subarray(0, 2)]
console.log('species at the end:', last.map((a) => a.constructor.name).join(' '))
