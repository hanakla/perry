// perry-test: run-timeout=100
// Views that die at once, beside a heap that stays alive: the collector's cost
// of a dead view. The median and the total count, not only the minimum, because a
// collection falls into some of the rounds.
const f32 = new Float32Array(2000)
const kept: object[] = []
for (let i = 0; i < 200000; i++) kept.push({ i })
let n = 0
const times: number[] = []
for (let r = 0; r < 31; r++) {
  const t = performance.now()
  for (let i = 0; i < 1000000; i++) n += f32.subarray(i & 1023, (i & 1023) + 4).length
  times.push(performance.now() - t)
}
const total = times.reduce((a, b) => a + b, 0)
times.sort((a, b) => a - b)
console.log('1M dead views min'.padEnd(22), times[0].toFixed(2), 'ms')
console.log('1M dead views median'.padEnd(22), times[15].toFixed(2), 'ms')
console.log('31M dead views total'.padEnd(22), total.toFixed(0), 'ms')
if (n < 0 || kept.length === 0) console.log('')
