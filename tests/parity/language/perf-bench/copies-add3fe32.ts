// perry-test: run-timeout=100
const N = 1000; let sink = 0;
const s = Symbol("s");
const list = (make: (i: number) => any): any[] => Array.from({ length: N }, (_, i) => make(i));
const error = list((i) => new Error("e" + i)), coded = list((i) => Object.assign(new Error("e"), { code: "E", errno: i, syscall: "open", path: "/x" }));
const map = list(() => new Map()), named = list((i) => Object.assign(new Map(), { a: i, b: 1 })), tagged = list((i) => Object.assign(new Error("e"), { a: i, [s]: 1 }));
const date = list(() => new Date(0)), dated = list((i) => Object.assign(new Date(0), { a: i, b: 1 })), fn = list((i) => Object.assign(() => i, { a: i, b: 1 }));
const forms: [string, (i: number) => any][] = [
  ["{...error}", (i) => ({ ...error[i] })],
  ["{...error}, 4 properties", (i) => ({ ...coded[i] })],
  ["{message, ...error}, 4 properties", (i) => ({ message: "m", ...coded[i] })],
  ["{...error}, a property and a symbol", (i) => ({ ...tagged[i] })],
  ["Object.assign({}, error), 4 properties", (i) => Object.assign({}, coded[i])],
  ["Object.assign({}, map)", (i) => Object.assign({}, map[i])],
  ["Object.assign({}, map), 2 properties", (i) => Object.assign({}, named[i])],
  ["{...date}, 2 properties", (i) => ({ ...dated[i] })],
  ["{...f}, 2 properties", (i) => ({ ...fn[i] })],
  ["Object.keys(date)", (i) => Object.keys(date[i])],
  ["Object.keys(date), 2 properties", (i) => Object.keys(dated[i])],
  ["Object.keys(error), 4 properties", (i) => Object.keys(coded[i])],
  ["Object.entries(map), 2 properties", (i) => Object.entries(named[i])],
  ["JSON.stringify(error), 4 properties", (i) => JSON.stringify(coded[i])],
];
for (const [name, f] of forms) {
  const run = () => { let t = 0; for (let i = 0; i < N; i++) if (f(i) !== undefined) t++; return t; };
  for (let r = 0; r < 30; r++) sink += run();
  let best = 1e9; const end = performance.now() + 250;
  while (performance.now() < end) { const t = performance.now(); sink += run(); best = Math.min(best, (performance.now() - t) * 1e6 / N); }
  console.log(name.padEnd(44) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
