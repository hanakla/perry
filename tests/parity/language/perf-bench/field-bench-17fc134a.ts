// perry-test: run-timeout=100
const N = 1000;
let sink = 0;
function measure(name: string, count: number, run: () => number): void {
  for (let r = 0; r < 30; r++) sink += run();
  let best = 1e18;
  const end = performance.now() + 250;
  while (performance.now() < end) {
    const start = performance.now();
    for (let r = 0; r < 5; r++) sink += run();
    best = Math.min(best, ((performance.now() - start) * 1e6) / 5 / count);
  }
  console.log(name, best.toFixed(2), "ns");
}

class Table {
  keys: number[] = [];
  anys: any[] = [];
  names: string[] = [];
  rows: { v: number }[] = [];
  constructor() {
    for (let k = 0; k < N; k++) { this.keys.push(k * 0.5); this.anys.push(k % 3 === 0 ? k : "s" + k); this.names.push("n" + k); this.rows.push({ v: k }); }
  }
  readNumbers(): number { let s = 0; for (let i = 0; i < this.keys.length; i++) s += this.keys[i]; return s; }
  readAny(): number { let s = 0; for (let i = 0; i < this.anys.length; i++) { if (typeof this.anys[i] === "number") s++; } return s; }
  readStrings(): number { let s = 0; for (let i = 0; i < this.names.length; i++) s += this.names[i].length; return s; }
  readObjects(): number { let s = 0; for (let i = 0; i < this.rows.length; i++) s += this.rows[i].v; return s; }
  writeNumbers(): number { for (let i = 0; i < this.keys.length; i++) this.keys[i] = i + 1; return this.keys.length; }
  updateNumbers(): number { for (let i = 0; i < this.keys.length; i++) this.keys[i] = this.keys[i] + 1; return this.keys.length; }
  writeAny(v: any): number { for (let i = 0; i < this.anys.length; i++) this.anys[i] = v; return this.anys.length; }
  writeStrings(v: string): number { for (let i = 0; i < this.names.length; i++) this.names[i] = v; return this.names.length; }
  writeObjects(v: { v: number }): number { for (let i = 0; i < this.rows.length; i++) this.rows[i] = v; return this.rows.length; }
  writeFresh(): number { for (let i = 0; i < this.rows.length; i++) this.rows[i] = { v: i }; return this.rows.length; }
}
const one = { v: 1 };
const t = new Table();
const w = new Table();
measure("field read number[]", N, () => t.readNumbers());
measure("field read any[]", N, () => t.readAny());
measure("field read string[]", N, () => t.readStrings());
measure("field read object[]", N, () => t.readObjects());
measure("field write number[] = i + 1", N, () => w.writeNumbers());
measure("field write number[] = a[i] + 1", N, () => w.updateNumbers());
measure("field write any[] = object", N, () => w.writeAny(one));
measure("field write any[] = number", N, () => w.writeAny(7));
measure("field write string[] = v", N, () => w.writeStrings("x"));
measure("field write object[] = v", N, () => w.writeObjects(one));
measure("field write object[] = { v: i }", N, () => w.writeFresh());
export {};
