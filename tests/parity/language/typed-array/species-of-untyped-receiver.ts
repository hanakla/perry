// The methods that create an array read `constructor` of the receiver. An
// untyped receiver holds the materialized `ArrayBuffer`, an unrelated key and
// then a `constructor` of its own: only the last one changes the result.
const names = ['slice', 'subarray', 'map', 'filter']
const kinds = (a: any): string =>
  names.map((name) => {
    const r = a[name](name === 'map' || name === 'filter' ? (x: number) => x : 1)
    return `${name} ${r.constructor.name} ${r.length} ${r[0]}`
  }).join('; ')
const direct = (a: any): string =>
  [a.slice(1, 3), a.subarray(1, 3), a.map((x: number) => x + 1), a.filter((x: number) => x > 1)]
    .map((r) => `${r.constructor.name}[${r.join()}]`).join(' ')
for (const K of [Uint8Array, Int16Array, Float64Array]) {
  const a: any = K.from([1, 2, 3, 4])
  console.log(kinds(a), direct(a))
  console.log(a.buffer.byteLength, kinds(a), direct(a))
  a.label = 'x'
  console.log(kinds(a), direct(a))
  a.constructor = Uint8ClampedArray
  console.log(kinds(a), direct(a))
  a.at = () => 'own at'
  console.log(a.at(0), a.indexOf(3), a.fill(7, 0, 1).join())
  Object.setPrototypeOf(a, { subarray: () => 'own prototype', join: () => 'own join' })
  console.log(a.subarray(1), a.join())
}
