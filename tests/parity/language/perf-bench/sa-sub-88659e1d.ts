// perry-test: run-timeout=100
const f32 = new Float32Array(2000), u8 = new Uint8Array(2000), u16 = new Uint16Array(2000), u32 = new Uint32Array(2000)
const shared = new ArrayBuffer(16000), view = new Float32Array(shared, 4000, 2000)
const out = new Float32Array(2000)
const parts: Float32Array[] = []
for (let i = 0; i < 200; i++) parts.push(new Float32Array(4))
let sink = 0
const cases: [string, () => void][] = [
  ['fill', () => { f32.fill(1); sink += f32[3] }],
  ['f32 subarray only', () => { let n = 0; for (let i = 0; i < 200; i++) n += f32.subarray(i, i + 4).length; sink += n }],
  ['f32 subarray [0]', () => { let n = 0; for (let i = 0; i < 200; i++) n += f32.subarray(i, i + 4)[0]; sink += n }],
  ['u8 subarray [0]', () => { let n = 0; for (let i = 0; i < 200; i++) n += u8.subarray(i, i + 4)[0]; sink += n }],
  ['u16 subarray [0]', () => { let n = 0; for (let i = 0; i < 200; i++) n += u16.subarray(i, i + 4)[0]; sink += n }],
  ['u32 subarray [0]', () => { let n = 0; for (let i = 0; i < 200; i++) n += u32.subarray(i, i + 4)[0]; sink += n }],
  ['view subarray [0]', () => { let n = 0; for (let i = 0; i < 200; i++) n += view.subarray(i, i + 4)[0]; sink += n }],
  ['read kept [0]', () => { let n = 0; for (let i = 0; i < 200; i++) n += parts[i][0]; sink += n }],
  ['set(subarray)', () => { for (let i = 0; i < 200; i++) out.set(f32.subarray(i, i + 16), i); sink += out[3] }],
  ['subarray + loop 16', () => { let n = 0; for (let i = 0; i < 200; i++) { const m = f32.subarray(i, i + 16); for (let k = 0; k < 16; k++) n += m[k] } sink += n }],
  ['fill+subarray', () => { f32.fill(1); let n = 0; for (let i = 0; i < 200; i++) n += f32.subarray(i, i + 4)[0]; sink += n }],
]
for (const [name, fn] of cases) {
  for (let i = 0; i < 3000; i++) fn()
  let best = Infinity
  for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < 400; i++) fn(); best = Math.min(best, (performance.now() - t) / 400) }
  console.log(name.padEnd(22), (best * 1000).toFixed(2), 'us')
}
if (sink === -1) console.log('')
