const TypedArray = Object.getPrototypeOf(Int8Array)
const P = TypedArray.prototype
const out: string[] = []
const one = (): number => 1
const put = (label: string, call: () => unknown): void => {
  let value: any
  try { value = call() } catch (e) { value = (e as Error).name }
  out.push(label + '=' + (typeof value === 'object' && value !== null ? 'view' + value.length : value))
}
const buf = Buffer.alloc(8)
;(Buffer.prototype as any).subarray = () => 'P'
;(Buffer.prototype as any).fill = () => 'P'
put('sub', () => buf.subarray(1))
put('subcall', () => buf.subarray(one()))
put('any', () => (buf as any).subarray(1))
put('spread', () => (buf as any).subarray(...[1, 2]))
put('fill', () => buf.fill(0))
put('fillcall', () => buf.fill(one()))
console.log(out.join(' '))
