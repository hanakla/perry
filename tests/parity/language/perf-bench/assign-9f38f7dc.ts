// perry-test: run-timeout=100
const N = 2000; let sink = 0;
class Point { x: number; y = 1; constructor(x: number) { this.x = x; } }
const two: any[] = [], ten: any[] = [], points: any[] = [], getters: any[] = [];
for (let i = 0; i < N; i++) {
  two.push({ x: i, y: i + 1 });
  ten.push({ x: i, b: 1, c: 2, d: 3, e: 4, f: 5, g: 6, h: 7, i: 8, j: 9 });
  points.push(new Point(i));
  getters.push({ x: i, get y() { return 1; } });
}
const forms: [string, () => number][] = [];
for (const [name, list] of [["2 keys", two], ["10 keys", ten], ["class instance", points], ["getter", getters]] as [string, any[]][]) {
  forms.push(["Object.assign({}, o), " + name, () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = Object.assign({}, list[i]); t += o.x; } return t; }]);
  forms.push(["Object.assign({z: 1}, o), " + name, () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = Object.assign({ z: 1 }, list[i]); t += o.x + o.z; } return t; }]);
}
forms.push(["{...o}, class instance", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { ...points[i] }; t += o.x; } return t; }]);
forms.push(["{z: 1, ...o}, class instance", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { z: 1, ...points[i] }; t += o.x + o.z; } return t; }]);
for (const [name, f] of forms) {
  for (let r = 0; r < 30; r++) sink += f();
  let best = 1e9; const end = performance.now() + 350;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 3; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 3 * 1e6 / N); }
  console.log(name.padEnd(44) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
