// Code that the program makes at run time replaces `Array.prototype.push`: an array of
// string literals gets what the replacement stores.
const item: any = { valueOf: () => "v", toString: () => "text" };
const push = Array.prototype.push;
const replace = new Function("value", "Array.prototype.push = function () { this[this.length] = value; return this.length; };");
function run(): string {
  const names: string[] = ["a"]; names.push("b"); names.push("c", "d");
  const map = new Map<string, number>(); let text = "";
  for (const name of names) { map.set(name, text.length); text += "[" + name + "]" + typeof name; }
  return text + " " + map.size + " " + map.has(item);
}
const before = run();
replace(item);
const after = run();
Array.prototype.push = push;
console.log(before); console.log(after);
