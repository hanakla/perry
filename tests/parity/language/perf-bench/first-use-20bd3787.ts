// perry-test: run-timeout=100
// us for the first and the second read of a method of a built-in prototype, each once in a fresh process.
const pick = (x: any): any => x;
const receivers: [string, any][] = [["array", pick([])], ["map", pick(new Map())], ["set", pick(new Set())], ["date", pick(new Date(5))], ["promise", pick(Promise.resolve(1))], ["regexp", pick(/a/)], ["error", pick(new Error("e"))], ["float64", pick(new Float64Array(1))], ["buffer", pick(Buffer.from("a"))], ["string", pick("a")], ["function", pick(() => 1)], ["object", pick({ a: 1 })]];
performance.now();
let sink: any;
for (const pass of ["first", "second"]) for (const [name, r] of receivers) {
  const t = performance.now();
  sink = name === "array" ? r.fill : name === "map" ? r.forEach : name === "set" ? r.forEach : name === "date" ? r.getDay : name === "promise" ? r.then : name === "regexp" ? r.exec : name === "error" ? r.toString : name === "float64" ? r.fill : name === "buffer" ? r.slice : name === "string" ? r.padEnd : name === "function" ? r.call : r.valueOf;
  console.log(pass, name, ((performance.now() - t) * 1000).toFixed(2));
}
if (sink === "x") console.log("sink", 0);
