// Code that is made from text stores an object where an append reads a string.
const log: string[] = [];
const box: { v: string } = { v: "plain" };
const names: string[] = ["a", "b"];
const last = { get v(): string { log.push("read last"); return "."; } };
function fromBox(rounds: number): string {
  let s = "";
  for (let i = 0; i < rounds; i++) s = s + box.v + names[i] + last.v;
  return s;
}
console.log(fromBox(names.length), log.splice(0).join(", "));
const store = new Function("box", "names", "log", `
  box.v = { valueOf() { log.push("valueOf box"); return "<box>"; }, toString() { return "toString"; } };
  names[1] = { valueOf() { log.push("valueOf name"); return "<name>"; }, toString() { return "toString"; } };
`);
store(box, names, log);
console.log(fromBox(names.length), log.splice(0).join(", "));
