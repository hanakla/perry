// perry-test: run-timeout=100
// `String(n)` inside a `+` chain where the `number` annotation of `n` is false.
// The call converts at its place, before the operands behind it, and accepts a
// Symbol. The annotation is erased, so it does not make the call redundant.

const log: string[] = [];
const later = (): string => (log.push("later"), "later");
const lying = (value: unknown): number => value as number;
const show = (place: string, text: string): void => console.log(place, text, log.splice(0).join(" "));

// The conversion allocates while the texts in front of it wait.
const pieces = { toString: () => (log.push("toString"), Array.from({ length: 6 }, (_, i) => "piece-" + i).join("/")) };
const values = [lying(pieces), lying(Symbol("s")), 7, lying("text"), lying(undefined)];
let shared = 0;

function parameter(n: number): void {
  show("first", String(n) + later() + "b");
  show("second", "a" + String(n) + later());
  show("third", later() + "a" + String(n) + later() + "b");
  show("twice", "a" + String(n) + String(n) + later() + String(n));
}
function local(value: number): void {
  const n: number = value;
  show("local", "a" + String(n) + later() + "b");
}
function captured(n: number): () => void {
  return () => show("captured", later() + "a" + String(n) + later() + "b");
}
function moduleVariable(): void {
  show("module", "a" + String(shared) + later() + "b");
}

for (const value of values) {
  parameter(value);
  local(value);
  captured(value)();
  shared = value;
  moduleVariable();
}

// Enough conversions to collect inside one: the texts in front of it move.
let wrong = 0;
for (let i = 0; i < 3000; i++) {
  const n = lying({ toString: () => Array.from({ length: 20 }, (_, k) => "value-" + (i + k)).join(",") });
  const text = "left-" + i + ":" + String(n) + ":right-" + i;
  if (!text.startsWith("left-" + i + ":value-" + i + ",") || !text.endsWith("value-" + (i + 19) + ":right-" + i)) wrong++;
}
console.log("wrong", wrong);
