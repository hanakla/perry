// An operand of `s = s + a + b` that looks like a string holds an object: each
// one is converted with `valueOf`, before the next operand is read.
import { patch, shared } from "../module/fixtures/append-operand-store.ts";

const log: string[] = [];
const item = (name: string): any => ({
  valueOf: () => (log.push(`valueOf ${name}`), `<${name}>`),
  toString: () => "toString",
});
const last = { get v(): string { log.push("read last"); return "."; } };

function append(read: (i: number) => any, rounds: number): string {
  let s = "";
  for (let i = 0; i < rounds; i++) s = s + read(i) + last.v;
  return s;
}
const show = (name: string, value: string): void => console.log(name, value, log.splice(0).join(", "));

// A store through `any`, into an array and into a field.
const names: string[] = ["a", "b", "c"];
function fromArray(rounds: number): string {
  let s = "";
  for (let i = 0; i < rounds; i++) s = s + names[i] + last.v;
  return s;
}
show("array", fromArray(names.length));
(names as any)[1] = item("stored");
show("array with an object", fromArray(names.length));

class Field { v: string = "field"; }
const field = new Field();
function fromField(rounds: number): string {
  let s = "";
  for (let i = 0; i < rounds; i++) s = s + field.v + last.v;
  return s;
}
show("field", fromField(2));
Object.assign(field, { v: item("assigned") });
show("field with an object", fromField(2));
Object.defineProperty(field, "v", { get: () => item("getter"), configurable: true });
show("getter", fromField(2));
Reflect.deleteProperty(field, "v");
Reflect.set(field, "v", item("reflect"));
show("Reflect.set", fromField(1));

const proxy: { v: string } = new Proxy({ v: "target" }, { get: () => item("proxy") }) as any;
function fromProxy(rounds: number): string {
  let s = "";
  for (let i = 0; i < rounds; i++) s = s + proxy.v + last.v;
  return s;
}
show("Proxy", fromProxy(2));

function fromModule(rounds: number): string {
  let s = "";
  for (let i = 0; i < rounds; i++) s = s + shared.v + last.v;
  return s;
}
show("module", fromModule(2));
patch(item("module"));
show("module with an object", fromModule(2));

const parsed: { v: string }[] = JSON.parse('[{ "v": "text" }, { "v": ["x", "y"] }, { "v": { "z": 1 } }]');
function fromJson(rounds: number): string {
  let s = "";
  for (let i = 0; i < rounds; i++) s = s + parsed[i].v + last.v;
  return s;
}
show("JSON.parse", fromJson(parsed.length));

const cloned: { v: string }[] = structuredClone([{ v: "text" }, { v: [1, [2, 3]] }, { v: new Map() }]) as any;
function fromClone(rounds: number): string {
  let s = "";
  for (let i = 0; i < rounds; i++) s = s + cloned[i].v + last.v;
  return s;
}
show("structuredClone", fromClone(cloned.length));

const holders: any[] = ["text", 1, null, undefined, true, 10n, item("any"), Symbol("any")];
for (let i = 0; i < holders.length; i++) {
  try {
    show("any", append(() => holders[i], 2));
  } catch (e) {
    show("any", (e as Error).name);
  }
}

// The same operands outside a loop.
const once = "[" + field.v + shared.v + proxy.v + "]";
show("one expression", once);
