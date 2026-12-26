// Every method of `%TypedArray%.prototype` with one set of arguments, on the
// twelve kinds and a Buffer, through an untyped receiver and through typed ones.
// A Buffer reads strings and encodings where a typed array converts to a number.
const text = (v: any): string => {
  if (typeof v === 'string') return JSON.stringify(v)
  if (v === null || typeof v !== 'object') return String(v)
  if (ArrayBuffer.isView(v)) return `${v.constructor.name}[${Array.from(v as any).map(String).join()}]`
  if (typeof v.next === 'function') return JSON.stringify([...v].map(String))
  return Object.prototype.toString.call(v)
}
let row: string[] = []
const t = (name: string, f: () => unknown): void => {
  try {
    row.push(`${name} ${text(f())}`)
  } catch (e) {
    row.push(`${name} ${(e as Error).name}`)
  }
}
const values = [5, 49, 0, 97, 5, 2]
const makers: [string, () => any][] = [
  Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array,
  Float16Array, Float32Array, Float64Array,
].map((K: any): [string, () => any] => [K.name, () => K.from(values)])
makers.push(['BigInt64Array', () => BigInt64Array.from(values.map(BigInt))])
makers.push(['BigUint64Array', () => BigUint64Array.from(values.map(BigInt))])
makers.push(['Buffer', () => Buffer.from(values)])

function untyped(make: () => any): void {
  let a = make()
  const big = typeof a[0] === 'bigint'
  const n = (x: number): any => (big ? BigInt(x) : x)
  t('at', () => [a.at(-1), a.at(), a.at('1'), a.at(9)].map(String).join())
  t('indexOf', () => [a.indexOf(n(5)), a.indexOf(n(5), 1), a.indexOf(n(5), -2), a.indexOf(n(261)), a.indexOf()].join())
  t('lastIndexOf', () => [a.lastIndexOf(n(5)), a.lastIndexOf(n(5), 3), a.lastIndexOf(n(5), -3), a.lastIndexOf(n(5), NaN)].join())
  t('includes', () => [a.includes(n(97)), a.includes(n(97), 4), a.includes(n(1)), a.includes(undefined)].join())
  t('strings', () => [a.indexOf('a'), a.lastIndexOf('a'), a.includes('1'), a.indexOf('5'), a.includes('a', 2)].join())
  t('join', () => [a.join(), a.join('-'), a.join(null), a.join(undefined)].join(' '))
  t('toLocaleString', () => a.toLocaleString())
  t('keys', () => a.keys())
  t('values', () => a.values())
  t('entries', () => a.entries())
  t('every', () => a.every((x: any, i: number, self: any) => self === a && i < 6))
  t('some', () => a.some((x: any) => x > 90))
  t('find', () => a.find((x: any) => x > 5))
  t('findLast', () => a.findLast((x: any) => x > 5))
  t('findIndex', () => a.findIndex((x: any) => x > 5))
  t('findLastIndex', () => a.findLastIndex((x: any) => x > 200))
  t('forEach', () => { let s = ''; a.forEach(function (this: any, x: any) { s += this.p + x }, { p: ':' }); return s })
  t('map', () => a.map((x: any) => x * n(3)))
  t('map to strings', () => a.map(() => '7'))
  t('filter', () => a.filter((x: any) => x > 4))
  t('reduce', () => a.reduce((s: any, x: any) => s + x))
  t('reduceRight', () => a.reduceRight((s: any, x: any) => s + ',' + x, ''))
  t('no callback', () => a.map())
  t('no callback', () => a.reduce(1))
  t('slice', () => { const s = a.slice(1, -1); s[0] = n(9); return String(a[1]) + text(s) })
  t('slice strings', () => a.slice('2', '4'))
  t('subarray', () => { const s = a.subarray(1, -1); s[0] = n(9); return String(a[1]) + text(s) })
  a = make()
  t('toReversed', () => a.toReversed())
  t('toSorted', () => a.toSorted())
  t('toSorted down', () => a.toSorted((x: any, y: any) => (x < y ? 1 : x > y ? -1 : 0)))
  t('sort null', () => a.sort(null))
  t('with', () => a.with(-1, n(300)))
  t('with range', () => a.with(6, n(1)))
  t('with string', () => a.with(0, '8'))
  t('copyWithin', () => make().copyWithin(1, 3, 5))
  t('fill', () => make().fill(n(300), 1, -1))
  t('fill string', () => make().fill('a'))
  t('fill digits', () => make().fill('12', 1))
  t('fill no value', () => make().fill())
  t('set', () => { const b = make(); b.set([n(1), n(2)], 4); return b })
  t('set string', () => { const b = make(); b.set('12', 1); return b })
  t('reverse', () => make().reverse() + '')
  t('sort', () => make().sort())
  t('array only', () => make().push(n(1)))
  t('array only', () => make().concat([1]))
}

function bytes(a: Uint8Array): void {
  t('at', () => [a.at(-1), a.at(9)].join())
  t('search', () => [a.indexOf(5, 1), a.lastIndexOf(5, 3), a.includes(97, 4), a.indexOf('a' as any), a.includes('1' as any)].join())
  t('join', () => a.join('-') + a.toString() + a.toLocaleString())
  t('iterate', () => [...a.keys(), ...a.values(), ...a.entries()].join())
  t('callbacks', () => [a.every((x) => x >= 0), a.some((x) => x > 90), a.find((x) => x > 5), a.findLast((x) => x > 5), a.findIndex((x) => x > 5), a.findLastIndex((x) => x > 200)].join())
  t('map', () => a.map((x) => x * 3))
  t('filter', () => a.filter((x) => x > 4))
  t('reduce', () => a.reduce((s, x) => s + x) + a.reduceRight((s, x) => s + ',' + x, ''))
  t('slice', () => a.slice(1, -1))
  t('subarray', () => a.subarray(1, -1))
  t('copies', () => [a.toReversed(), a.toSorted(), a.with(-1, 300)].map(text).join())
  t('copyWithin', () => a.copyWithin(1, 3, 5))
  t('fill string', () => a.fill('12' as any, 5))
  t('set', () => { a.set([1, 2], 4); a.set('7' as any); return a })
  t('sort', () => a.sort((x, y) => y - x))
  t('reverse', () => a.reverse())
  t('fill', () => a.fill(300, 1, -1))
}
function floats(a: Float32Array): void {
  t('at', () => [a.at(-1), a.at(9)].join())
  t('search', () => [a.indexOf(5, 1), a.lastIndexOf(5, 3), a.includes(97, 4), a.indexOf('a' as any), a.includes('1' as any)].join())
  t('join', () => a.join('-') + a.toString() + a.toLocaleString())
  t('iterate', () => [...a.keys(), ...a.values(), ...a.entries()].join())
  t('map', () => a.map((x) => x * 3))
  t('filter', () => a.filter((x) => x > 4))
  t('reduce', () => a.reduce((s, x) => s + x) + a.reduceRight((s, x) => s + ',' + x, ''))
  t('slice', () => a.slice(1, -1))
  t('subarray', () => a.subarray(1, -1))
  t('copies', () => [a.toReversed(), a.toSorted(), a.with(-1, 300)].map(text).join())
  t('copyWithin', () => a.copyWithin(1, 3, 5))
  t('set', () => { a.set([1, 2], 4); a.set('7' as any); return a })
  t('sort', () => a.sort((x, y) => y - x))
  t('fill', () => a.reverse().fill(300, 1, -1))
}
const flush = (label: string): void => {
  for (const line of row) console.log(label, line)
  row = []
}
for (const [name, make] of makers) {
  untyped(make)
  flush(name)
}
bytes(Uint8Array.from(values))
flush('typed Uint8Array')
bytes(Buffer.from(values))
flush('typed Buffer')
floats(Float32Array.from(values))
flush('typed Float32Array')
