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
P.set = () => 'P'
P.copyWithin = () => 'P'
P.reverse = () => 'P'
put('set', () => buf.set([1]))
put('setcall', () => buf.set([one()]))
put('cw', () => buf.copyWithin(0, 1))
put('cwcall', () => buf.copyWithin(0, one()))
put('rev', () => buf.reverse())
put('anyrev', () => (buf as any).reverse())
console.log(out.join(' '))
