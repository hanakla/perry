// `String(n)` inside a `+` chain where the `number` annotation of `n` is false.
// The call converts at its place, before the operands behind it, and accepts a
// Symbol. The annotation is erased, so it does not make the call redundant.

const log: string[] = [];
const later = (): string => (log.push("later"), "later");
const chain = (n: number): string => "a" + String(n) + later() + "b";

const object = { toString: () => (log.push("toString"), "o") };
console.log(chain(object as unknown as number), log.join(" "));
console.log(chain(Symbol("s") as unknown as number));
