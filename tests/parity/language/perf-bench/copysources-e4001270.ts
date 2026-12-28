// perry-test: run-timeout=100
const N = 1000; let sink = 0;
const fill = <T>(f: (i: number) => T): T[] => Array.from({ length: N }, (_, i) => f(i));
class Point { x: number; y = 1; constructor(i: number) { this.x = i; } }
const plain: any[] = fill((i) => ({ x: i, y: i + 1 }));
const point: any[] = fill((i) => new Point(i));
const getter: any[] = fill((i) => ({ x: i, get y() { return 1; } }));
const array: any[] = fill((i) => [i, 1, 2, 3, 4, 5, 6, 7]);
const map: any[] = fill((i) => new Map([[i, i]]));
const bytes: any[] = fill((i) => new Uint8Array([i, 1, 2, 3, 4, 5, 6, 7]));
const buffer: any[] = fill((i) => Buffer.from([i, 1, 2, 3, 4, 5, 6, 7]));
const doubles: any[] = fill((i) => new Float64Array([i, 1, 2, 3, 4, 5, 6, 7]));
const text: any[] = fill((i) => "text" + i);
const spread = (s: any[]) => () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { ...s[i] }; t += o === s[i] ? 1 : 0; } return t; };
const after = (s: any[]) => () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { z: 1, ...s[i] }; t += o.z; } return t; };
const assign = (s: any[]) => () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = Object.assign({}, s[i]); t += o === s[i] ? 1 : 0; } return t; };
const onto = (s: any[]) => () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = Object.assign({ z: 1 }, s[i]); t += o.z; } return t; };
const sources: [string, any[]][] = [["object", plain], ["instance", point], ["getter", getter], ["array of 8", array], ["Map", map], ["string", text], ["Uint8Array of 8", bytes], ["Buffer of 8", buffer], ["Float64Array of 8", doubles]];
const forms: [string, (s: any[]) => () => number][] = [["{...s}", spread], ["{z: 1, ...s}", after], ["Object.assign({}, s)", assign], ["Object.assign({z: 1}, s)", onto]];
for (const [what, source] of sources) for (const [form, make] of forms) {
  const f = make(source);
  let end = performance.now() + 40;
  while (performance.now() < end) sink += f();
  let best = 1e9; end = performance.now() + 120;
  while (performance.now() < end) { const t = performance.now(); sink += f(); best = Math.min(best, (performance.now() - t) * 1e6 / N); }
  console.log((what + " " + form).padEnd(46) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
