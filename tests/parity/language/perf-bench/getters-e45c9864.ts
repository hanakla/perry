// perry-test: run-timeout=100
const N = 2000; let sink = 0;
const named: any[] = [], indexed: any[] = [], hidden: any[] = [], hiddenIndexed: any[] = [];
for (let i = 0; i < N; i++) {
  named.push({ a: i, get b() { return 1; }, c: 2, d: 3 });
  indexed.push({ a: i, get b() { return 1; }, 7: 2, 3: 3 });
  hidden.push(Object.defineProperty({ a: i, b: 1, c: 2 }, "h", { value: 0, enumerable: false }));
  hiddenIndexed.push(Object.defineProperty({ a: i, 7: 1, 3: 2 }, "h", { value: 0, enumerable: false }));
}
const forms: [string, () => number][] = [];
for (const [name, list] of [["getter", named], ["getter and 2 indices", indexed], ["hidden key", hidden], ["hidden key and 2 indices", hiddenIndexed]] as [string, any[]][]) {
  forms.push(["{...o}, " + name, () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { ...list[i] }; t += o.a; } return t; }]);
  forms.push(["{z: 1, ...o}, " + name, () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { z: 1, ...list[i] }; t += o.a + o.z; } return t; }]);
}
for (const [name, f] of forms) {
  if (["{...o}, getter", "{z: 1, ...o}, getter and 2 indices", "{...o}, hidden key"].includes(name)) continue;
  for (let r = 0; r < 30; r++) sink += f();
  let best = 1e9; const end = performance.now() + 350;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 3; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 3 * 1e6 / N); }
  console.log(name.padEnd(44) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
