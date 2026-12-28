// perry-test: run-timeout=100
// Methods that an Array has too, on a typed array by what the program knows and has read, and on an Array.
let sink = 0
const time = (name: string, fn: () => void) => {
  for (let i = 0; i < 300; i++) fn()
  let best = Infinity
  for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < 60; i++) fn(); best = Math.min(best, (performance.now() - t) / 60) }
  console.log(name.padEnd(40), (best * 1000).toFixed(2), 'us')
}
const N = 200, twice = (x: number) => x * 2
const each = (state: string, t: Float32Array, a: any) => {
  time(`known at, ${state}`, () => { let n = 0; for (let i = 0; i < N; i++) n += t.at(i & 7)!; sink += n })
  time(`known slice, ${state}`, () => { let n = 0; for (let i = 0; i < N; i++) n += t.slice(i & 3, 6).length; sink += n })
  time(`known indexOf, ${state}`, () => { let n = 0; for (let i = 0; i < N; i++) n += t.indexOf(i & 7); sink += n })
  time(`known map, ${state}`, () => { let n = 0; for (let i = 0; i < N; i++) n += t.map(twice).length; sink += n })
  time(`any at, ${state}`, () => { let n = 0; for (let i = 0; i < N; i++) n += a.at(i & 7); sink += n })
  time(`any slice, ${state}`, () => { let n = 0; for (let i = 0; i < N; i++) n += a.slice(i & 3, 6).length; sink += n })
  time(`any indexOf, ${state}`, () => { let n = 0; for (let i = 0; i < N; i++) n += a.indexOf(i & 7); sink += n })
  time(`any map, ${state}`, () => { let n = 0; for (let i = 0; i < N; i++) n += a.map(twice).length; sink += n })
}
const values = [0, 1, 2, 3, 4, 5, 6, 7]
const make = () => new Float32Array(values)
each('nothing read', make(), make())
const x = make(), y = make()
sink += x.buffer.byteLength + y.buffer.byteLength
each('buffer read', x, y)
sink += Object.keys(Float32Array.prototype).length
each('prototype read', make(), make())
;(Object.getPrototypeOf(Float32Array.prototype) as any).sum = () => 0
each('member added', make(), make())
const array = [0, 1, 2, 3, 4, 5, 6, 7], anyArray: any = values
time('Array at', () => { let n = 0; for (let i = 0; i < N; i++) n += array.at(i & 7)!; sink += n })
time('Array slice', () => { let n = 0; for (let i = 0; i < N; i++) n += array.slice(i & 3, 6).length; sink += n })
time('any Array at', () => { let n = 0; for (let i = 0; i < N; i++) n += anyArray.at(i & 7); sink += n })
time('any Array slice', () => { let n = 0; for (let i = 0; i < N; i++) n += anyArray.slice(i & 3, 6).length; sink += n })
if (sink === -1) console.log('')
