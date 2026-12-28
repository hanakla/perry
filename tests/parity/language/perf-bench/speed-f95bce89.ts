// perry-test: run-timeout=100
const N = 1000; let sink = 0;
const list = (make: (i: number) => any): any[] => Array.from({ length: N }, (_, i) => make(i));
const map = list((i) => new Map([["k", i]])), named = list((i) => Object.assign(new Map(), { a: i, b: "x" })), set = list(() => new Set([1])), promise = list(() => Promise.resolve(1));
const date = list((i) => Object.assign(new Date(0), { a: i, b: "x" })), error = list((i) => Object.assign(new Error("e"), { code: "E", errno: i })), holder = list((i) => ({ id: i, cache: map[i] })), plain = list((i) => ({ a: i, b: "x" }));
function sizeOf(m: any): any { return m.size; }
const forms: [string, (i: number) => any][] = [
  ["JSON.stringify(map)", (i) => JSON.stringify(map[i])], ["JSON.stringify(set)", (i) => JSON.stringify(set[i])], ["JSON.stringify(promise)", (i) => JSON.stringify(promise[i])], ["JSON.stringify({id, map})", (i) => JSON.stringify(holder[i])], ["JSON.stringify(map), 2 properties", (i) => JSON.stringify(named[i])],
  ["JSON.stringify(error), 2 properties", (i) => JSON.stringify(error[i])], ["JSON.stringify(object)", (i) => JSON.stringify(plain[i])],
  ["m.size, any", (i) => sizeOf(map[i])], ["s.size, any", (i) => sizeOf(set[i])],
  ["Object.entries(map)", (i) => Object.entries(map[i])], ["Object.entries(map), 2 properties", (i) => Object.entries(named[i])], ["Object.values(map), 2 properties", (i) => Object.values(named[i])], ["Object.entries(date), 2 properties", (i) => Object.entries(date[i])], ["Object.values(error), 2 properties", (i) => Object.values(error[i])], ["Object.entries(object)", (i) => Object.entries(plain[i])],
];
for (const [name, f] of forms) {
  const run = () => { let t = 0; for (let i = 0; i < N; i++) if (f(i) !== undefined) t++; return t; };
  for (let r = 0; r < 30; r++) sink += run();
  let best = 1e9; const end = performance.now() + 250;
  while (performance.now() < end) { const t = performance.now(); sink += run(); best = Math.min(best, (performance.now() - t) * 1e6 / N); }
  console.log(name.padEnd(44) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
