const TypedArray = Object.getPrototypeOf(Int8Array)
const out: string[] = []
const put = (label: string, value: unknown): void => { out.push(label + '=' + (typeof value === 'object' && value !== null ? 'view' + (value as Uint8Array).length : value)) }
let shared = 0
const bytes = new Uint8Array(8)
const floats = new Float32Array(8)
Object.defineProperty(TypedArray.prototype, 'subarray', { configurable: true, get() { shared = 7; return (n: number) => 'got' + n } })
put('u8', bytes.subarray(shared))
shared = 0
put('f32', floats.subarray(shared))
console.log(out.join(' '))
