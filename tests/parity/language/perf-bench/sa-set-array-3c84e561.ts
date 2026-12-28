// perry-test: run-timeout=100
// `set` from an ordinary Array of numbers, the form that fills a buffer: a literal and a pushed array.
const a16 = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45], a1000: number[] = []
for (let i = 0; i < 1000; i++) a1000.push(i & 127)
const u8 = new Uint8Array(2000), buf = Buffer.alloc(2000), f32 = new Float32Array(2000)
let sink = 0
const cases: [string, number, () => void][] = [
  ['u8 set array 16', 300, () => { for (let i = 0; i < 200; i++) u8.set(a16, i); sink += u8[3] }],
  ['u8 set array 1000', 20, () => { for (let i = 0; i < 200; i++) u8.set(a1000, i); sink += u8[3] }],
  ['Buffer set array 16', 300, () => { for (let i = 0; i < 200; i++) buf.set(a16, i); sink += buf[3] }],
  ['Buffer set array 1000', 20, () => { for (let i = 0; i < 200; i++) buf.set(a1000, i); sink += buf[3] }],
  ['f32 set array 1000', 20, () => { for (let i = 0; i < 200; i++) f32.set(a1000, i); sink += f32[3] }],
]
for (const [name, reps, fn] of cases) {
  for (let i = 0; i < reps * 4; i++) fn()
  let best = Infinity
  for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < reps; i++) fn(); best = Math.min(best, (performance.now() - t) / reps) }
  console.log(name.padEnd(22), (best * 1000).toFixed(2), 'us')
}
if (sink === -1) console.log('')
