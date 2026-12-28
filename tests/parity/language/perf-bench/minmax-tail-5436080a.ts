// perry-test: run-timeout=100
let sink = 0;
function measure(name: string, list: any[]): void {
  const calls = Math.ceil(200000 / list.length);
  const run = (): number => {
    let t = 0;
    for (let i = 0; i < calls; i++) t += Math.max(...list);
    return t;
  };
  for (let r = 0; r < 20; r++) sink += run();
  let best = 1e9;
  const end = performance.now() + 1000;
  while (performance.now() < end) {
    const start = performance.now();
    sink += run();
    best = Math.min(best, ((performance.now() - start) / calls) * 1e6);
  }
  console.log(name, best.toFixed(1), "ns");
}
const numbers = Array.from({ length: 1000 }, (_, i) => i);
measure("3 numbers", [1, 2, 3]);
measure("3 numbers, a string", [1, 2, 3, "4"]);
measure("1000 numbers", numbers);
measure("1000 numbers, a string", [...numbers, "2000"]);
measure("a string, 1000 numbers", ["2000", ...numbers]);
if (sink === 0.5) console.log(sink);
export {};
