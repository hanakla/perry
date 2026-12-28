// perry-test: run-timeout=100
// One `+` or one append: the kinds of the right side and the false annotations.
const log: string[] = [];
const object = (): any => ({ valueOf() { log.push("valueOf"); return 1; }, toString() { log.push("toString"); return "S"; } });
class Value { static valueOf() { log.push("static valueOf"); return 7; } }
class Text { static toString() { log.push("static toString"); return "T"; } }
const hinted = (): any => ({ [Symbol.toPrimitive](hint: string) { log.push(hint); return "P"; } });
const later = (): string => { log.push("later"); return "L"; };
const plusAssign = (v: any, rounds: number): string => { let s = "x"; for (let i = 0; i < rounds; i++) s += v; return s; };
const plainAdd = (v: any, rounds: number): string => { let s = "x"; for (let i = 0; i < rounds; i++) s = s + v; return s; };
const numberAssign = (v: number, rounds: number): string => { let s = "x"; for (let i = 0; i < rounds; i++) s += v; return s; };
const textAssign = (v: string, rounds: number): string => { let s = "x"; for (let i = 0; i < rounds; i++) s += v; return s; };
const forms: [string, (v: any) => any][] = [
  ["any s += v", (v) => plusAssign(v, 2)], ["any s = s + v", (v) => plainAdd(v, 2)],
  ["number s += v", (v) => numberAssign(v, 2)], ["string s += v", (v) => textAssign(v, 2)],
  ["number x + n", (n: number) => "x" + n], ["number n + x", (n: number) => n + "x"],
  ["string x + n", (n: string) => "x" + n], ["string n + x", (n: string) => n + "x"],
  ["boolean x + n", (n: boolean) => "x" + n], ["any x + n", (n: any) => "x" + n], ["any n + x", (n: any) => n + "x"],
  ["number long + n", (n: number) => "a longer literal " + n], ["number text + n", (n: number) => later() + n], ["number n + text", (n: number) => n + later()],
  ["number `x${n}`", (n: number) => `x${n}`], ["number `${n}`", (n: number) => `${n}`], ["string `${n}`", (n: string) => `${n}`], ["string `x${n}`", (n: string) => `x${n}`],
  ["number String(n)", (n: number) => String(n)], ["number x + String(n)", (n: number) => "x" + String(n)], ["string String(n)", (n: string) => String(n)],
  ["number n + n", (n: number) => n + n], ["string n + n", (n: string) => n + n], ["string n + n + n", (n: string) => n + n + n],
  ["string concat", (n: string) => "x".concat(n)], ["string n.concat", (n: string) => (n as any).concat?.("y")],
  ["number join", (n: number) => [n, n].join()], ["array of number + x", (n: number) => { const a: number[] = [n]; return "x" + a[0]; }],
];
const values: [string, () => any][] = [["object", object], ["class with valueOf", () => Value], ["class with toString", () => Text], ["hinted", hinted], ["symbol", () => Symbol("s")], ["true", () => true], ["bigint", () => 5n], ["date", () => new Date(0).toISOString() && Object.assign(new Date(0), { toString: () => "date", valueOf: () => 3 })], ["array", () => [1, [2, 3]]], ["null", () => null]];
const calls = forms;
const nameOf = (value: number, call: number): string => `${values[value][0]} | ${forms[call][0]}`;
const groupOf = (call: number): number => call;
const groups = forms.length;
function runOne(value: number, call: number): void {
  let text = "";
  try { const r = forms[call][1](values[value][1]()); text = typeof r + " " + String(r); } catch (e) { text = "throws " + (e as Error).name; }
  console.log(`${nameOf(value, call)} | ${text} | ${log.splice(0).join(" ")} |`);
}
// A form that ends the process does not end the others: each form runs in a process of its own.
import { spawnSync } from "node:child_process";
const last = process.argv[process.argv.length - 1];
const child = (arg: string): { out: string; bad: string } => {
  const node = process.execPath.endsWith("node");
  const r = spawnSync(process.execPath, node ? ["--no-warnings", "--experimental-strip-types", process.argv[1], arg] : [arg], { encoding: "utf8" });
  return { out: r.stdout ?? "", bad: r.signal ? String(r.signal) : r.status ? "exit " + r.status : "" };
};
if (/^\d+(:\d+)*$/.test(last)) {
  const [group, value, call] = last.split(":").map(Number);
  if (value !== undefined) runOne(value, call);
  else for (let v = 0; v < values.length; v++) for (let c = 0; c < calls.length; c++) if (groupOf(c) === group) runOne(v, c);
} else {
  for (let g = 0; g < groups; g++) {
    const all = child(String(g));
    if (all.bad === "") { process.stdout.write(all.out); continue; }
    for (let v = 0; v < values.length; v++) for (let c = 0; c < calls.length; c++) if (groupOf(c) === g) {
      const one = child(g + ":" + v + ":" + c);
      process.stdout.write(one.bad === "" ? one.out : nameOf(v, c) + " | CRASH " + one.bad + " | |\n");
    }
  }
  console.log("done 1");
}
