// perry-test: run-timeout=100
const time = (name: string, count: number, fn: () => number) => {
  let sink = 0
  for (let i = 0; i < count * 2; i++) sink += fn()
  let best = Infinity
  for (let r = 0; r < 20; r++) {
    const start = performance.now()
    for (let i = 0; i < count; i++) sink += fn()
    best = Math.min(best, (performance.now() - start) / count)
  }
  console.log(name.padEnd(30), (best * 1e6).toFixed(2), 'ns')
  if (sink === -1) console.log('')
}
for (const [name, Kind] of [['f64', Float64Array], ['u8', Uint8Array]] as [string, any][]) {
  for (const [length, count] of [[8, 10000], [100000, 4]]) {
    const array = new Kind(length)
    for (let i = 0; i < length; i++) array[i] = i & 7
    time(`${name} indexOf of ${length}`, count, () => array.indexOf(9))
    time(`${name} lastIndexOf of ${length}`, count, () => array.lastIndexOf(9))
  }
}
