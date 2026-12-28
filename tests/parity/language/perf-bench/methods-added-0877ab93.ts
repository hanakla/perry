// perry-test: run-timeout=100
const u8 = new Uint8Array(256), f32 = new Float32Array(256), small8 = new Uint8Array(8), small32 = new Float32Array(8)
class Reader {
  pos = 0
  bytes: Uint8Array
  floats: Float32Array
  constructor(bytes: Uint8Array, floats: Float32Array) { this.bytes = bytes; this.floats = floats }
  viewBytes(): number { return this.bytes.subarray(this.pos).length }
  viewFloats(): number { return this.floats.subarray(this.pos).length }
}
const reader = new Reader(u8, f32)
let calls = 0
const next = (): number => { calls = (calls + 1) & 63; return calls }
const node = Buffer.alloc(256)
// A program that adds a method of its own to the prototype.
;(Uint8Array.prototype as any).first = function (this: Uint8Array) { return this[0] }
Object.getPrototypeOf(Int8Array).prototype.last = function (this: Uint8Array) { return this[this.length - 1] }
const keys = ['subarray', 'slice']
const xs = [1, 5]
const list = Array.from({ length: 64 }, (_, i) => i), map = new Map(list.map((i) => [i, i])), set = new Set(list)
let sink = 0
const N = 200
const cases: [string, () => void][] = [
  ['u8 subarray(this.pos)', () => { let n = 0; for (let i = 0; i < N; i++) { reader.pos = i; n += reader.viewBytes() } sink += n }],
  ['u8 subarray(f())', () => { let n = 0; for (let i = 0; i < N; i++) n += u8.subarray(next()).length; sink += n }],
  ['u8 subarray(1)', () => { let n = 0; for (let i = 0; i < N; i++) n += u8.subarray(1).length; sink += n }],
  ['u8 subarray(i, i + 4)', () => { let n = 0; for (let i = 0; i < N; i++) n += u8.subarray(i, i + 4).length; sink += n }],
  ['u8 set(arr)', () => { for (let i = 0; i < N; i++) u8.set(small8, i); sink += u8[3] }],
  ['u8 set(arr, f())', () => { for (let i = 0; i < N; i++) u8.set(small8, next()); sink += u8[3] }],
  ['u8 slice()', () => { let n = 0; for (let i = 0; i < N; i++) n += small8.slice().length; sink += n }],
  ['u8 fill(0)', () => { for (let i = 0; i < N; i++) small8.fill(0); sink += small8[3] }],
  ['u8 copyWithin(0, 1)', () => { for (let i = 0; i < N; i++) small8.copyWithin(0, 1); sink += small8[3] }],
  ['u8 copyWithin(0, f())', () => { for (let i = 0; i < N; i++) u8.copyWithin(0, next()); sink += u8[3] }],
  ['f32 subarray(this.pos)', () => { let n = 0; for (let i = 0; i < N; i++) { reader.pos = i; n += reader.viewFloats() } sink += n }],
  ['f32 subarray(f())', () => { let n = 0; for (let i = 0; i < N; i++) n += f32.subarray(next()).length; sink += n }],
  ['f32 set(arr)', () => { for (let i = 0; i < N; i++) f32.set(small32, i); sink += f32[3] }],
  ['f32 slice()', () => { let n = 0; for (let i = 0; i < N; i++) n += small32.slice().length; sink += n }],
  ['f32 fill(0)', () => { for (let i = 0; i < N; i++) small32.fill(0); sink += small32[3] }],
  ['any u8 subarray(f())', () => { const a: any = u8; let n = 0; for (let i = 0; i < N; i++) n += a.subarray(next()).length; sink += n }],
  ['any f32 subarray(f())', () => { const a: any = f32; let n = 0; for (let i = 0; i < N; i++) n += a.subarray(next()).length; sink += n }],
  ['u8 subarray(...xs)', () => { const a: any = u8; let n = 0; for (let i = 0; i < N; i++) n += a.subarray(...xs).length; sink += n }],
  ['u8 subarray(...[1, 2])', () => { const a: any = u8; let n = 0; for (let i = 0; i < N; i++) n += a.subarray(...[1, 2]).length; sink += n }],
  ['u8 subarray(...[f()])', () => { const a: any = u8; let n = 0; for (let i = 0; i < N; i++) n += a.subarray(...[next()]).length; sink += n }],
  ['u8[k](1)', () => { const a: any = u8; let n = 0; for (let i = 0; i < N; i++) n += a[keys[i & 1]](1).length; sink += n }],
  ['u8[k](f())', () => { const a: any = u8; let n = 0; for (let i = 0; i < N; i++) n += a[keys[i & 1]](next()).length; sink += n }],
  ['array at(f())', () => { let n = 0; for (let i = 0; i < N; i++) n += list.at(next())!; sink += n }],
  ['map get(f())', () => { let n = 0; for (let i = 0; i < N; i++) n += map.get(next())!; sink += n }],
  ['set has(f())', () => { let n = 0; for (let i = 0; i < N; i++) if (set.has(next())) n++; sink += n }],
  ['any array at(f())', () => { const a: any = list; let n = 0; for (let i = 0; i < N; i++) n += a.at(next()); sink += n }],
  ['any map get(f())', () => { const a: any = map; let n = 0; for (let i = 0; i < N; i++) n += a.get(next()); sink += n }],
  ['any set has(f())', () => { const a: any = set; let n = 0; for (let i = 0; i < N; i++) if (a.has(next())) n++; sink += n }],
  ['buffer copyWithin(0, f())', () => { for (let i = 0; i < N; i++) node.copyWithin(0, next()); sink += node[3] }],
]
for (const [name, fn] of cases) {
  for (let i = 0; i < 2000; i++) fn()
  let best = Infinity
  for (let r = 0; r < 10; r++) { const t = performance.now(); for (let i = 0; i < 300; i++) fn(); best = Math.min(best, (performance.now() - t) / 300) }
  console.log(name + ':', (best * 1e6 / N).toFixed(2))
}
if (sink === -1) console.log('')
