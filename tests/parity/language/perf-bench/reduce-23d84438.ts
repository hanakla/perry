// perry-test: run-timeout=100
const time = (name: string, count: number, fn: () => number) => {
  let sink = 0
  for (let i = 0; i < count * 2; i++) sink += fn()
  let best = Infinity
  for (let r = 0; r < 20; r++) {
    const start = performance.now()
    for (let i = 0; i < count; i++) sink += fn()
    best = Math.min(best, (performance.now() - start) / count)
  }
  console.log(name.padEnd(30), (best * 1e6).toFixed(2), 'ns')
  if (sink === -1) console.log('')
}
const f64_8 = new Float64Array(8)
for (let i = 0; i < 8; i++) f64_8[i] = i & 7
time('f64 reduce of 8', 10000, () => f64_8.reduce((sum, value) => sum + value, 0))
const f64_100000 = new Float64Array(100000)
for (let i = 0; i < 100000; i++) f64_100000[i] = i & 7
time('f64 reduce of 100000', 4, () => f64_100000.reduce((sum, value) => sum + value, 0))
const u8_8 = new Uint8Array(8)
for (let i = 0; i < 8; i++) u8_8[i] = i & 7
time('u8 reduce of 8', 10000, () => u8_8.reduce((sum, value) => sum + value, 0))
const u8_100000 = new Uint8Array(100000)
for (let i = 0; i < 100000; i++) u8_100000[i] = i & 7
time('u8 reduce of 100000', 4, () => u8_100000.reduce((sum, value) => sum + value, 0))
