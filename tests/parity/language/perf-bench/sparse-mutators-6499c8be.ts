// perry-test: run-timeout=100
// Mutators of an Array whose last element is at 3000000, in ms per call.
const far = 3000000;
const make = (kind: string): any[] => {
  const a: any[] = [1, 2, 3, 4];
  a[far] = 9;
  if (kind === "sealed") Object.seal(a);
  if (kind === "nonext") Object.preventExtensions(a);
  if (kind === "rolen") Object.defineProperty(a, "length", { writable: false });
  return a;
};
const ops: [string, (a: any[]) => unknown][] = [
  ["pop", (a) => a.pop()], ["shift", (a) => a.shift()], ["unshift", (a) => a.unshift(0)],
  ["splice11", (a) => a.splice(1, 1)], ["spliceRepl", (a) => a.splice(1, 1, "y")], ["reverse", (a) => a.reverse()],
];
let sink = 0;
for (const kind of ["plain", "sealed", "nonext", "rolen"]) for (const [name, op] of ops) {
  if (name === "reverse" && kind !== "plain") continue;
  const a = make(kind);
  const t = performance.now();
  try { op(a); } catch { sink++; }
  console.log(`${kind}-${name}`, (performance.now() - t).toFixed(3));
  sink += a.length;
}
if (sink < 0) console.log("sink", sink);
