// `at`, `slice`, `indexOf` and `map` of a typed array whose `.buffer` or
// prototype was read, that owns a method, whose prototypes were written, or
// that has a prototype of its own: through a receiver of a known type and
// through an untyped one.
const known = (a: Float32Array): string =>
  [a.at(-1), a.slice(1, 3), a.indexOf(3), a.map((x) => x * 2)].map(String).join(' ')
const untyped = (a: any): string =>
  [a.at(-1), a.slice(1, 3), a.indexOf(3), a.map((x: number) => x * 2)].map(String).join(' ')
const show = (label: string, a: any): void => {
  console.log(label, '|', known(a), '|', untyped(a))
}
const make = (): Float32Array => new Float32Array([1, 2, 3, 4])
const typedArrayPrototype: any = Object.getPrototypeOf(Float32Array.prototype)

const local = make()
console.log(local.at(1), local.slice(2).join(), local.indexOf(4), local.map((x) => x + 1).join())
show('untouched', make())
const read = make()
console.log(read.buffer.byteLength)
show('buffer read', read)
console.log(Object.getOwnPropertyNames(Float32Array.prototype).join())
show('prototype read', make())
console.log(read.at(1), read.slice(2).join(), read.indexOf(4), read.map((x) => x + 1).join())

const own: any = make()
own.label = 'label'
show('own unrelated member', own)
own.at = () => 'own at'
show('own at', own)
delete own.at
show('own at deleted', own)

class Plain extends Float32Array {}
class Overrides extends Float32Array {
  at(i: number): any { return `at ${i} of ${this.length}` }
}
show('subclass', new Plain([1, 2, 3, 4]))
console.log(new Plain([1, 2]).slice(1).constructor.name, new Plain([1, 2]).map((x) => x).constructor.name)
show('subclass with at', new Overrides([1, 2, 3, 4]))
const relinked: any = make()
Object.setPrototypeOf(relinked, Object.create(Float32Array.prototype, { at: { value: () => 'relinked at' } }))
show('relinked', relinked)
Object.setPrototypeOf(relinked, Float32Array.prototype)
show('relinked back', relinked)

typedArrayPrototype.sum = function (this: any) { return this.reduce((s: number, x: number) => s + x) }
show('unrelated member added', make())
console.log((make() as any).sum())
const at = typedArrayPrototype.at
typedArrayPrototype.at = function (this: any, i: number) { return `shared at ${at.call(this, i)}` }
show('shared at replaced', make())
console.log(local.at(1), new Uint8Array([7, 8]).at(-1), new Float64Array([5]).at(0))
;(Float32Array.prototype as any).at = () => 'kind at'
show('kind at added', make())
console.log(local.at(1), new Uint8Array([7, 8]).at(-1))
delete (Float32Array.prototype as any).at
typedArrayPrototype.at = at
show('restored', make())
delete typedArrayPrototype.map
try {
  show('map deleted', make())
} catch (e) {
  console.log((e as Error).name)
}
