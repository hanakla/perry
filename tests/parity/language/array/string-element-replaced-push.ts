// The program replaces `Array.prototype.push`: an array of string literals gets what
// the replacement stores.
const item: any = { valueOf: () => "v", toString: () => "text" };
const push = Array.prototype.push;
Array.prototype.push = function (this: any[], ...values: any[]): number { this[this.length] = values.length > 0 ? item : undefined; return this.length; };
function run(): string {
  const names: string[] = ["a"]; names.push("b"); names.push("c", "d");
  const map = new Map<string, number>(); let text = "";
  for (const name of names) { map.set(name, text.length); text += "[" + name + "]" + typeof name; }
  return text + " " + map.size + " " + map.has(item);
}
const line = run();
Array.prototype.push = push;
console.log(line);
