// perry-test: run-timeout=100
// The forms that reach `Object.setPrototypeOf` and the species of a typed array.
const time = (name: string, fn: () => number) => {
  let sink = 0
  for (let i = 0; i < 500; i++) sink += fn()
  let best = Infinity
  for (let r = 0; r < 30; r++) { const t = performance.now(); for (let i = 0; i < 200; i++) sink += fn(); best = Math.min(best, (performance.now() - t) / 200) }
  console.log(name.padEnd(30), (best * 1000).toFixed(2), 'us')
  if (sink === -1) console.log('')
}
const parents: any[] = [{ a: 1 }, { a: 2 }]
const plain: any = {}
const target: any = function () { return 1 }
const f32 = new Float32Array(2000), u8 = new Uint8Array(2000), small = new Float32Array(8)
time('setPrototypeOf fresh function', () => { let n = 0; for (let i = 0; i < 100; i++) { const f: any = () => i; Object.setPrototypeOf(f, parents[i & 1]); n += f.a } return n })
time('setPrototypeOf same function', () => { for (let i = 0; i < 100; i++) Object.setPrototypeOf(target, parents[i & 1]); return target.a })
time('setPrototypeOf fresh object', () => { let n = 0; for (let i = 0; i < 100; i++) { const o: any = { i }; Object.setPrototypeOf(o, parents[i & 1]); n += o.a } return n })
time('setPrototypeOf same object', () => { for (let i = 0; i < 100; i++) Object.setPrototypeOf(plain, parents[i & 1]); return plain.a })
time('f32 slice 4', () => { let n = 0; for (let i = 0; i < 100; i++) n += f32.slice(i, i + 4).length; return n })
time('u8 slice 4', () => { let n = 0; for (let i = 0; i < 100; i++) n += u8.slice(i, i + 4).length; return n })
time('f32 map 8', () => { let n = 0; for (let i = 0; i < 100; i++) n += small.map((v) => v + 1).length; return n })
time('f32 filter 8', () => { let n = 0; for (let i = 0; i < 100; i++) n += small.filter((v) => v === 0).length; return n })
