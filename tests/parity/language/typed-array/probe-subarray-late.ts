const TypedArray = Object.getPrototypeOf(Int8Array)
const out: string[] = []
const put = (label: string, value: unknown): void => { out.push(label + '=' + (typeof value === 'object' && value !== null ? 'view' + (value as Uint8Array).length : value)) }
const builtin = TypedArray.prototype.subarray
const bytes = new Uint8Array(8)
const floats = new Float32Array(8)
const late = (): number => { TypedArray.prototype.subarray = () => 'late'; return 1 }
put('u8', bytes.subarray(late()))
TypedArray.prototype.subarray = builtin
put('f32', floats.subarray(late()))
TypedArray.prototype.subarray = builtin
put('u8valueOf', bytes.subarray({ valueOf() { late(); return 2 } } as any))
TypedArray.prototype.subarray = builtin
console.log(out.join(' '))
