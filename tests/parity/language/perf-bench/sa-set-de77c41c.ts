// perry-test: run-timeout=100
// `set` without a `subarray` in the same call, and a source of another kind.
const out = new Float32Array(2000), bytes = new Uint8Array(2000), doubles = new Float64Array(16)
const part = new Float32Array(16).fill(2), long = new Float32Array(1000).fill(3), bytePart = new Uint8Array(16).fill(4)
let sink = 0
const cases: [string, () => void][] = [
  ['f32 set 16', () => { for (let i = 0; i < 200; i++) out.set(part, i); sink += out[3] }],
  ['f32 set 1000', () => { for (let i = 0; i < 200; i++) out.set(long, i); sink += out[3] }],
  ['u8 set 16', () => { for (let i = 0; i < 200; i++) bytes.set(bytePart, i); sink += bytes[3] }],
  ['f32 set f64 16', () => { for (let i = 0; i < 200; i++) out.set(doubles, i); sink += out[3] }],
]
for (const [name, fn] of cases) {
  for (let i = 0; i < 2000; i++) fn()
  let best = Infinity
  for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < 300; i++) fn(); best = Math.min(best, (performance.now() - t) / 300) }
  console.log(name.padEnd(22), (best * 1000).toFixed(2), 'us')
}
if (sink === -1) console.log('')
