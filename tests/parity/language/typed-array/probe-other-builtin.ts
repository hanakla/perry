const TypedArray = Object.getPrototypeOf(Int8Array)
const P = TypedArray.prototype
const out: string[] = []
const one = (): number => 1
const put = (label: string, call: () => unknown): void => {
  let value: any
  try { value = call() } catch (e) { value = (e as Error).name }
  out.push(label + '=' + (typeof value === 'object' && value !== null ? 'view' + value.length : value))
}
const u8 = new Uint8Array(8), f32 = new Float32Array(8)
P.subarray = P.slice
const shares = (a: any, b: any): boolean => a.buffer === b.buffer
put('u8', () => shares(u8.subarray(1), u8))
put('u8call', () => shares(u8.subarray(one()), u8))
put('f32', () => shares(f32.subarray(1), f32))
put('f32call', () => shares(f32.subarray(one()), f32))
console.log(out.join(' '))
