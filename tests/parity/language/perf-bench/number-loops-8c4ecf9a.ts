// perry-test: run-timeout=100
// A loop over numbers inside one step of a generator. Time for one round of the loop.
const N = 4000; let sink = 0;
const data: number[] = []; for (let i = 0; i < N; i++) data.push(i & 15);
const typed = new Float64Array(N); for (let i = 0; i < N; i++) typed[i] = i & 15;
// The later case names the binding: it has a dead zone.
function* namedNumber(op: number, n: number): any { yield 0; switch (op) { case 0: const step = n & 7; yield 1; let t = 0; for (let i = 0; i < n; i++) t += i * step; yield t; break; default: yield step; } }
function* namedArray(op: number, n: number): any { yield 0; switch (op) { case 0: const a = data; yield 1; let t = 0; for (let i = 0; i < n; i++) t += a[i]; yield t; break; default: yield a[0]; } }
function* namedTyped(op: number, n: number): any { yield 0; switch (op) { case 0: const a = new Float64Array(n); yield 1; let t = 0; for (let i = 0; i < n; i++) { a[i] = i; t += a[i]; } yield t; break; default: yield a[0]; } }
function* namedCounter(op: number, n: number): any { yield 0; switch (op) { case 0: let t = 0; yield 1; for (let i = 0; i < n; i++) t += i & 3; yield t; break; default: yield t; } }
function* namedSameStep(op: number, n: number): any { yield 0; switch (op) { case 0: const step = n & 7; let t = 0; for (let i = 0; i < n; i++) t += i * step; yield t; break; default: yield step; } }
// No other case names it.
function* ownNumber(op: number, n: number): any { yield 0; switch (op) { case 0: const step = n & 7; yield 1; let t = 0; for (let i = 0; i < n; i++) t += i * step; yield t; break; default: yield op; } }
function* ownArray(op: number, n: number): any { yield 0; switch (op) { case 0: const a = data; yield 1; let t = 0; for (let i = 0; i < n; i++) t += a[i]; yield t; break; default: yield op; } }
function* noSwitch(n: number): any { const step = n & 7; yield 1; let t = 0; for (let i = 0; i < n; i++) t += i * step + typed[i]; yield t; }
function drain(g: any): number { let t = 0; for (const v of g) t += v; return t; }
const forms: [string, () => number][] = [
  ["dead zone: number after a yield", () => drain(namedNumber(0, N))], ["dead zone: array after a yield", () => drain(namedArray(0, N))],
  ["dead zone: typed array", () => drain(namedTyped(0, N))], ["dead zone: written sum", () => drain(namedCounter(0, N))],
  ["dead zone: number in one step", () => drain(namedSameStep(0, N))],
  ["none: number after a yield", () => drain(ownNumber(0, N))], ["none: array after a yield", () => drain(ownArray(0, N))], ["none: no switch", () => drain(noSwitch(N))],
];
for (const [name, f] of forms) {
  for (let r = 0; r < 200; r++) sink += f();
  let best = 1e9; const end = performance.now() + 250;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(36) + best.toFixed(3) + " ns");
}
if (sink === 0.5) console.log(sink);
