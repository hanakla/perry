const TypedArray = Object.getPrototypeOf(Int8Array)
const out: string[] = []
const put = (label: string, value: unknown): void => { out.push(label + '=' + (typeof value === 'object' && value !== null ? 'view' + (value as Uint8Array).length : value)) }
const one = (): number => 1
const box = { at: 1 }
let shared = 1
TypedArray.prototype.subarray = () => 'P'
const calls = (bytes: Uint8Array, floats: Float32Array, start: number): void => {
  put('lit', bytes.subarray(1))
  put('param', bytes.subarray(start, start + 2))
  put('shared', bytes.subarray(shared))
  put('call', bytes.subarray(one()))
  put('prop', bytes.subarray(box.at, box.at + 2))
  put('any', (bytes as any).subarray(1))
  put('spread', (bytes as any).subarray(...[1, 2]))
  put('f32call', floats.subarray(one()))
}
calls(new Uint8Array(8), new Float32Array(8), 1)
shared++
console.log(out.join(' '))
