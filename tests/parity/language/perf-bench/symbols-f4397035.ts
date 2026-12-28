// perry-test: run-timeout=100
const N = 2000; let sink = 0;
const s = Symbol("s"), u = Symbol("u");
const data: any[] = [], hidden: any[] = [], getter: any[] = [];
for (let i = 0; i < N; i++) {
  data.push({ a: i, b: 1, [s]: 2, [u]: 3 });
  hidden.push(Object.defineProperty({ a: i, b: 1, [s]: 2, [u]: 3 }, "h", { value: 0, enumerable: false }));
  getter.push({ a: i, get b() { return 1; }, [s]: 2, [u]: 3 });
}
const forms: [string, () => number][] = [];
for (const [name, list] of [["2 symbols", data], ["2 symbols and a hidden key", hidden], ["2 symbols and a getter", getter]] as [string, any[]][]) {
  forms.push(["{...o}, " + name, () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { ...list[i] }; t += o.a + o[s]; } return t; }]);
  forms.push(["{z: 1, ...o}, " + name, () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { z: 1, ...list[i] }; t += o.a + o[s]; } return t; }]);
}
for (const [name, f] of forms) {
  for (let r = 0; r < 30; r++) sink += f();
  let best = 1e9; const end = performance.now() + 350;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 3; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 3 * 1e6 / N); }
  console.log(name.padEnd(44) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
