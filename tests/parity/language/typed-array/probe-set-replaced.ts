const TypedArray = Object.getPrototypeOf(Int8Array)
const out: string[] = []
const put = (label: string, value: unknown): void => { out.push(label + '=' + (typeof value === 'object' && value !== null ? 'view' + (value as Uint8Array).length : value)) }
TypedArray.prototype.set = () => 'P'
put('u8', new Uint8Array(8).set([1]))
put('u8c', new Uint8ClampedArray(8).set([1]))
put('f32', new Float32Array(8).set([1]))
console.log(out.join(' '))
