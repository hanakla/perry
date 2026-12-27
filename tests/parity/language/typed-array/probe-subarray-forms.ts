// Each line is one form of call, labelled.
const TypedArray = Object.getPrototypeOf(Int8Array)
const builtin = TypedArray.prototype.subarray
const builtinSet = TypedArray.prototype.set
const show = (label: string, f: () => unknown): void => {
  let out: unknown
  try { out = f() } catch (e) { out = (e as Error).constructor.name }
  console.log(label, typeof out === 'object' && out !== null ? 'view ' + (out as Uint8Array).length : out)
}
const one = (): number => 1
const box = { at: 1 }
let shared = 0

const inFunction = (bytes: Uint8Array, start: number): void => {
  show('literal', () => bytes.subarray(1))
  console.log('parameter', bytes.subarray(start) as unknown === 'patched')
  console.log('call', bytes.subarray(one()) as unknown === 'patched')
  console.log('property', bytes.subarray(box.at, box.at + 2) as unknown === 'patched')
  console.log('any', (bytes as any).subarray(1) === 'patched')
  console.log('spread', (bytes as any).subarray(...[1, 2]) === 'patched')
}
TypedArray.prototype.subarray = () => 'patched'
const bytes = new Uint8Array(8)
inFunction(bytes, 1)
console.log('module call', bytes.subarray(one()) as unknown === 'patched')
console.log('module property', bytes.subarray(box.at) as unknown === 'patched')
const floats = new Float32Array(8)
console.log('float call', floats.subarray(one()) as unknown === 'patched')
TypedArray.prototype.subarray = builtin

shared = 0
Object.defineProperty(TypedArray.prototype, 'subarray', {
  configurable: true,
  get() { shared = 7; return (n: number) => 'got ' + n },
})
console.log('inherited getter, module variable', bytes.subarray(shared))
shared = 0
console.log('inherited getter, float', floats.subarray(shared))
Object.defineProperty(TypedArray.prototype, 'subarray', { configurable: true, writable: true, value: builtin })

const late = (): number => { TypedArray.prototype.subarray = () => 'late'; return 1 }
console.log('late, bytes', (bytes.subarray(late()) as unknown) === 'late')
TypedArray.prototype.subarray = builtin
console.log('late, floats', (floats.subarray(late()) as unknown) === 'late')
TypedArray.prototype.subarray = builtin

const order = { valueOf() { TypedArray.prototype.subarray = () => 'late'; return 2 } }
console.log('valueOf', bytes.subarray(order as any).length)
TypedArray.prototype.subarray = builtin

TypedArray.prototype.set = () => 'patched set'
console.log('set', bytes.set([1]) as unknown, floats.set([1]) as unknown)
TypedArray.prototype.set = builtinSet
