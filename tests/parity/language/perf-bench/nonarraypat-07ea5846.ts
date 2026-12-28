// perry-test: run-timeout=100
const N = 2000; let sink = 0;
const sets: Set<number>[] = [], own: any[] = [], strs: string[] = [];
class Two { a: number; b: number; constructor(a: number, b: number) { this.a = a; this.b = b; } *[Symbol.iterator]() { yield this.a; yield this.b; } }
for (let i = 0; i < N; i++) { sets.push(new Set([i, i + 1])); own.push(new Two(i, i + 1)); strs.push(String.fromCharCode(97 + i % 26, 98 + i % 25)); }
function run(list: any[]): number { let a: any, b: any, t = 0; for (let i = 0; i < N; i++) { [a, b] = list[i]; t += b === undefined ? 0 : 1; } return t; }
function def(list: any[]): number { let t = 0; for (let i = 0; i < N; i++) { const [a = 1, b = 2] = list[i]; t += b === a ? 0 : 1; } return t; }
const cases: [string, () => number][] = [['[a, b] = set', () => run(sets)], ['[a, b] = own iterator', () => run(own)], ['[a, b] = string', () => run(strs)], ['[a = 1, b = 2] = set', () => def(sets)], ['[a = 1, b = 2] = string', () => def(strs)]];
for (const [name, f] of cases) { for (let i = 0; i < 30; i++) sink += f(); let b = 1e9; for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 5; i++) sink += f(); b = Math.min(b, (performance.now() - t) / 5 * 1e6 / N); } console.log(name + '\t' + b.toFixed(2)); }
if (sink === 0.5) console.log(sink);
