const TypedArray = Object.getPrototypeOf(Int8Array)
const P = TypedArray.prototype
const out: string[] = []
const one = (): number => 1
const put = (label: string, call: () => unknown): void => {
  let value: any
  try { value = call() } catch (e) { value = (e as Error).name }
  out.push(label + '=' + (typeof value === 'object' && value !== null ? 'view' + value.length : value))
}
const u8 = new Uint8Array(8)
const subarray = P.subarray, copyWithin = P.copyWithin
const late = (): number => { P.subarray = P.copyWithin = () => 'late'; return 1 }
const run = (label: string, call: () => unknown): void => { put(label, call); P.subarray = subarray; P.copyWithin = copyWithin }
run('plain', () => u8.subarray(late()))
run('spread', () => (u8 as any).subarray(...[late(), 3]))
run('computed', () => (u8 as any)['sub' + 'array'](late()))
run('cw', () => u8.copyWithin(0, late()))
console.log(out.join(' '))
