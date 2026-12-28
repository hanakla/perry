// perry-test: run-timeout=100
// The parts of `subarray` and of a call by name. The owner of `owner` gets an
// ArrayBuffer object on the first `subarray`; `view` lies over a real one.
const owner: any = new Float32Array(2000), view: any = new Float32Array(new ArrayBuffer(8000))
const fresh: any = new Float32Array(2000), read: any = new Float32Array(2000)
const plain = new Float32Array(2000), typedOwner = new Float32Array(2000), typedBytes = new Uint8Array(2000)
const bytes: any = new Uint8Array(2000), part8 = new Uint8Array(16)
let sink = read.buffer.byteLength
const time = (name: string, fn: () => void) => {
  for (let i = 0; i < 1000; i++) fn()
  let best = Infinity
  for (let r = 0; r < 15; r++) { const t = performance.now(); for (let i = 0; i < 200; i++) fn(); best = Math.min(best, (performance.now() - t) / 200) }
  console.log(name.padEnd(34), (best * 1000).toFixed(2), 'us')
}
time('any at', () => { let n = 0; for (let i = 0; i < 200; i++) n += fresh.at(i); sink += n })
time('any at after .buffer', () => { let n = 0; for (let i = 0; i < 200; i++) n += read.at(i); sink += n })
time('any fill 4', () => { for (let i = 0; i < 200; i++) fresh.fill(1, i, i + 4); sink += fresh[3] })
time('any fill 4 after .buffer', () => { for (let i = 0; i < 200; i++) read.fill(1, i, i + 4); sink += read[3] })
time('any subarray of an owner', () => { let n = 0; for (let i = 0; i < 200; i++) n += owner.subarray(i, i + 4).length; sink += n })
time('any subarray of a view', () => { let n = 0; for (let i = 0; i < 200; i++) n += view.subarray(i, i + 4).length; sink += n })
time('read .buffer', () => { let n = 0; for (let i = 0; i < 200; i++) n += typedOwner.buffer === null ? 1 : 0; sink += n })
time('new view of a buffer', () => { const b = typedOwner.buffer; let n = 0; for (let i = 0; i < 200; i++) n += new Float32Array(b, i * 4, 4).length; sink += n })
time('f32 slice 4', () => { let n = 0; for (let i = 0; i < 200; i++) n += plain.slice(i, i + 4).length; sink += n })
time('u8 slice 4', () => { let n = 0; for (let i = 0; i < 200; i++) n += typedBytes.slice(i, i + 4).length; sink += n })
time('f32 fill 4', () => { for (let i = 0; i < 200; i++) plain.fill(1, i, i + 4); sink += plain[3] })
time('u8 fill 4', () => { for (let i = 0; i < 200; i++) typedBytes.fill(1, i, i + 4); sink += typedBytes[3] })
time('any u8 set 16', () => { for (let i = 0; i < 200; i++) bytes.set(part8, i); sink += bytes[3] })
if (sink === -1) console.log('')
