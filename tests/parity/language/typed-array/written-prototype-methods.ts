// A method call on a typed array reads the member from its prototype chain, so
// it runs what the program wrote there. The read comes before the arguments,
// and happens once.
const TypedArray = Object.getPrototypeOf(Int8Array)
const shared = TypedArray.prototype
const names = ['subarray', 'set', 'slice', 'fill', 'copyWithin'] as const
const one = (): number => 1
const box = { at: 1 }
const show = (value: any): string => (ArrayBuffer.isView(value) ? value.constructor.name + (value as Uint8Array).length : String(value))

// Runs `body` while `holder` has `descriptor` under `name`, then restores it.
const during = (holder: any, name: string, descriptor: PropertyDescriptor, body: () => void): void => {
  const before = Object.getOwnPropertyDescriptor(holder, name)
  Object.defineProperty(holder, name, { configurable: true, ...descriptor })
  try {
    body()
  } finally {
    if (before) Object.defineProperty(holder, name, before)
    else delete holder[name]
  }
}

const bytes = new Uint8Array(8)
const clamped = new Uint8ClampedArray(8)
const floats = new Float32Array(8)

const everyForm = (label: string, u8: Uint8Array, u8c: Uint8ClampedArray, f32: Float32Array, at: number): void => {
  const any: any = u8
  console.log(label, 'uint8', [
    show(u8.subarray(1)), show(u8.subarray(at, at + 2)), show(u8.subarray(one())), show(u8.subarray(box.at)),
    show(any.subarray(1)), show(any.subarray(...[1, 2])), show(any['subarray'](one())),
    show(u8.set([1])), show(u8.set([one()])), show(u8.slice(1)), show(u8.slice(one())),
    show(u8.fill(0)), show(u8.fill(one())), show(u8.copyWithin(0, 1)), show(u8.copyWithin(0, one())),
  ].join())
  console.log(label, 'clamped', [
    show(u8c.subarray(1)), show(u8c.subarray(one())), show(u8c.set([1])), show(u8c.slice(1)),
    show(u8c.fill(0)), show(u8c.copyWithin(0, 1)),
  ].join())
  console.log(label, 'float32', [
    show(f32.subarray(1)), show(f32.subarray(one())), show(f32.set([1])), show(f32.slice(1)),
    show(f32.fill(0)), show(f32.copyWithin(0, 1)),
  ].join())
}
const all = (label: string): void => everyForm(label, bytes, clamped, floats, 1)

all('unwritten')
for (const name of names) {
  during(shared, name, { value: () => 'new ' + name, writable: true }, () => all('replaced ' + name))
  during(Uint8Array.prototype, name, { value: () => 'own ' + name, writable: true }, () => all('on Uint8Array ' + name))
}
all('restored')

// `this` and the arguments reach the replacement; an own property still wins.
during(shared, 'fill', { value(this: Uint8Array, ...args: unknown[]) { return this.length + ':' + args.length }, writable: true }, () => {
  console.log(bytes.fill(1, 2, 3), (bytes as any).fill(), clamped.fill(1))
  const own = new Uint8Array(2)
  ;(own as any).fill = () => 'on the array'
  console.log(own.fill(0))
})

// One read per call, before the arguments.
let log: string[] = []
let counter = 0
const note = (text: string): number => {
  log.push(text)
  return 1
}
const getter = (result: unknown): PropertyDescriptor => ({
  get() {
    log.push('get')
    counter = 5
    return result
  },
})
const logged = (label: string, call: () => unknown): void => {
  log = []
  counter = 0
  const result = call()
  console.log(label, show(result), log.join())
}
for (const [label, holder] of [['shared', shared], ['kind', Uint8Array.prototype], ['own', bytes]] as const) {
  during(holder, 'subarray', getter((n: number) => 'got ' + n), () => {
    logged(label + ' plain', () => bytes.subarray(2))
    logged(label + ' call', () => bytes.subarray(note('argument')))
    logged(label + ' variable', () => bytes.subarray(counter))
  })
}
const builtin = shared.subarray
during(shared, 'subarray', getter(builtin), () => {
  logged('builtin plain', () => bytes.subarray(2))
  logged('builtin call', () => bytes.subarray(note('argument')))
  logged('builtin float32', () => floats.subarray(2))
})

// The method is the one read before an argument replaced it, whatever that
// argument allocates.
const late = (name: string) => (): number => {
  shared[name] = () => 'late'
  let garbage: unknown[] = []
  for (let i = 0; i < 2000; i++) garbage = [garbage.length, 'x' + i]
  return garbage.length - 1
}
const restored = (name: string, call: () => unknown): void => {
  during(shared, name, { value: shared[name], writable: true }, () => console.log('late', name, show(call())))
}
restored('subarray', () => bytes.subarray(late('subarray')()))
restored('subarray', () => (bytes as any).subarray(...[late('subarray')(), 3]))
restored('subarray', () => (bytes as any)['subarray'](late('subarray')()))
restored('slice', () => clamped.slice(late('slice')()))
restored('fill', () => bytes.fill(late('fill')()))
restored('copyWithin', () => bytes.copyWithin(0, late('copyWithin')()))
restored('set', () => bytes.set([late('set')()]))
restored('subarray', () => bytes.subarray({ valueOf: late('subarray') } as any))
// The same, from a method the program wrote.
during(shared, 'subarray', { value: (n: number) => 'first ' + n, writable: true }, () => {
  console.log(show(bytes.subarray(late('subarray')())))
})

// Another builtin in its place, and none.
during(shared, 'subarray', { value: shared.slice, writable: true }, () => {
  const copies = [bytes.subarray(1), bytes.subarray(one()), floats.subarray(1)]
  console.log(copies.map((copy) => copy.length), copies[0].buffer === bytes.buffer, copies[2].buffer === floats.buffer)
})
const fill = Object.getOwnPropertyDescriptor(shared, 'fill')!
delete shared.fill
try {
  bytes.fill(0)
} catch (e) {
  console.log((e as Error).name, (e as Error).message)
}
Object.defineProperty(shared, 'fill', fill)
console.log(show(bytes.fill(0)))
