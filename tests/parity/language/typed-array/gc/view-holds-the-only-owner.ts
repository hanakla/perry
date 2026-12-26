// The first store of the owner into a new view runs no write barrier, so the
// collector must find that owner through the view alone, also when the
// collection comes between the birth of the view and its first use.
const collect = typeof gc === 'function' ? gc : () => {}
const kept: Float32Array[] = []
for (let i = 0; i < 20000; i++) {
  const owner = new Float32Array(16).fill(i)
  if (i % 1000 === 0) {
    kept.push(owner.subarray(3, 6))
    collect()
  } else owner.subarray(1, 2)
}
collect()
console.log(kept.map((view) => view[2] + view.buffer.byteLength).join())
