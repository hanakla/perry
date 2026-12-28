// perry-test: run-timeout=100
// Calls of `subarray` and `set` that the short paths refuse: they pay the check
// and then take the complete path. The last rows run after a write to
// %TypedArray%.prototype, which ends the short paths for every kind.
const f32 = new Float32Array(2000), out = new Float32Array(2000), tagged: any = new Float32Array(2000)
tagged.constructor = Float32Array
const tracking = new Float32Array(new (ArrayBuffer as any)(8000, { maxByteLength: 16000 }))
const plain = Array.from({ length: 16 }, (_, i) => i), part = new Float32Array(16)
let sink = 0
const time = (name: string, fn: () => void) => {
  for (let i = 0; i < 1000; i++) fn()
  let best = Infinity
  for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < 200; i++) fn(); best = Math.min(best, (performance.now() - t) / 200) }
  console.log(name.padEnd(34), (best * 1000).toFixed(2), 'us')
}
const views = () => { let n = 0; for (let i = 0; i < 200; i++) n += f32.subarray(i, i + 4).length; sink += n }
const copies = () => { for (let i = 0; i < 200; i++) out.set(part, i); sink += out[3] }
time('own constructor subarray', () => { let n = 0; for (let i = 0; i < 200; i++) n += tagged.subarray(i, i + 4).length; sink += n })
time('string argument subarray', () => { let n = 0; for (let i = 0; i < 200; i++) n += f32.subarray('3' as any, i + 4).length; sink += n })
time('length-tracking subarray', () => { let n = 0; for (let i = 0; i < 200; i++) n += tracking.subarray(i).length; sink += n })
time('f32 set array 16', () => { for (let i = 0; i < 200; i++) out.set(plain, i); sink += out[3] })
time('string offset set', () => { for (let i = 0; i < 200; i++) out.set(part, '3' as any); sink += out[3] });
Object.getPrototypeOf(Float32Array).prototype.extra = 1
time('written prototype subarray', views)
time('written prototype set', copies)
if (sink === -1) console.log('')
