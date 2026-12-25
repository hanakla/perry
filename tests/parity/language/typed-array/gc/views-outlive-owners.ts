// Guards the reclaim of whole blocks of dead byte views: a block that also holds
// a live view, and the owner only that view keeps, must survive it. Collections
// run between births, among blocks that hold dead views, live views, or both,
// and the freed blocks are used again. Owners are inline or in a native block.
const kinds: any[] = [Uint8Array, Int16Array, Uint32Array, Float32Array, Float64Array, Uint8ClampedArray]
type Kept = { view: any; want: number }

function make(i: number): Kept {
  const size = i % 50 === 0 ? 5000 : 8 + (i % 60)
  const owner = new kinds[i % kinds.length](size)
  const want = (i * 7) % 200
  owner.fill(want)
  const at = i % (size - 4)
  return { view: owner.subarray(at, at + 4).subarray(1), want }
}

function check(kept: Kept[]): void {
  for (const { view, want } of kept) {
    if (view.length !== 3) throw new Error(`length ${view.length}`)
    for (let j = 0; j < 3; j++) if (view[j] !== want) throw new Error(`read ${view[j]}, wrote ${want}`)
  }
}

const collect = typeof gc === 'function' ? gc : () => {}
const kept: Kept[] = []
let births = 0
for (let i = 0; i < 12000; i++) {
  const made = make(i)
  if (i % 7 === 0) kept[(i / 7) % 500] = made
  for (let j = 0; j < 12; j++) births += made.view.subarray(j % 3).length
  if (i % 400 === 0) {
    collect()
    check(kept)
  }
}
collect()
check(kept)

let bytes = 0
for (const { view } of kept) bytes += new Uint8Array(view.buffer).length
collect()
check(kept)
console.log(kept.length, births, bytes)
