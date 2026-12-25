// A new [[Prototype]] of a built-in constructor stays when the program first
// reads the constructor after the change. The kinds of parent: `%Error%`,
// another interface, `%TypedArray%` and `%Function.prototype%`.
const link = { inherited: 'link' }
const constructors: any[] = [RangeError, CustomEvent, File, Int16Array, Map]
for (const constructor of constructors) {
  const pieces: string[] = []
  for (let i = 0; i < 200; i++) pieces.push(`${i}`)
  console.log(Object.setPrototypeOf(constructor, link) === constructor, pieces.length)
}
for (const constructor of constructors) {
  console.log(constructor.name, Object.getPrototypeOf(constructor) === link, constructor.inherited)
}
console.log(Reflect.setPrototypeOf(MessageEvent, null), Object.getPrototypeOf(MessageEvent))
const Syntax: any = SyntaxError
Syntax.__proto__ = link
console.log(Object.getPrototypeOf(Syntax) === link)

// The prototype objects keep their own parents.
console.log(new RangeError('range') instanceof Error, Object.getPrototypeOf(CustomEvent.prototype) === Event.prototype)
