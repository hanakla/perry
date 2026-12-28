// perry-test: run-timeout=100
// Time of the uses of an element of a `string[]`.
const N = 2000; let sink = 0;
const w: string[] = ["alpha", "beta", "gamma", "delta"]; w.push("omega");
class Holder { w: string[] = ["alpha", "beta", "gamma", "delta"]; }
const h = new Holder(); const o: any = { alpha: 1, beta: 2, gamma: 3, delta: 4 }; const s = "abcdefgh";
const d: any = { alpha: 1, beta: 2, gamma: 3, delta: 4 }; const c: any = { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8 };
function find(list: string[], name: string): number { for (let i = 0; i < list.length; i++) if (list[i] === name) return i; return -1; }
const cases: [string, () => number][] = [
  ['length', () => { let t = 0; for (let i = 0; i < N; i++) { t += w[i & 3].length; } return t; }],
  ["length of a field's element", () => { let t = 0; for (let i = 0; i < N; i++) { t += h.w[i & 3].length; } return t; }],
  ['=== of two elements', () => { let t = 0; for (let i = 0; i < N; i++) { if (w[i & 3] === w[(i + 1) & 3]) t++; } return t; }],
  ['=== text', () => { let t = 0; for (let i = 0; i < N; i++) { if (w[i & 3] === "beta") t++; } return t; }],
  ['< of two elements', () => { let t = 0; for (let i = 0; i < N; i++) { if (w[i & 3] < w[(i + 1) & 3]) t++; } return t; }],
  ['charCodeAt', () => { let t = 0; for (let i = 0; i < N; i++) { t += w[i & 3].charCodeAt(1); } return t; }],
  ['hash of charCodeAt', () => { let t = 0; for (let i = 0; i < N; i++) { t = (t ^ w[i & 3].charCodeAt(1)) | 0; } return t; }],
  ['indexOf on an element', () => { let t = 0; for (let i = 0; i < N; i++) { t += w[i & 3].indexOf("a"); } return t; }],
  ['indexOf argument', () => { let t = 0; for (let i = 0; i < N; i++) { t += "alphabetagamma".indexOf(w[i & 3]); } return t; }],
  ['slice', () => { let t = 0; for (let i = 0; i < N; i++) { t += w[i & 3].slice(1).length; } return t; }],
  ['toUpperCase', () => { let t = 0; for (let i = 0; i < N; i++) { t += w[i & 3].toUpperCase().length; } return t; }],
  ['object key, read', () => { let t = 0; for (let i = 0; i < N; i++) { t += o[w[i & 3]]; } return t; }],
  ['object key, delete and write', () => { let t = 0; for (let i = 0; i < N; i++) { delete d[w[i & 3]]; d[w[i & 3]] = i; } return t; }],
  ['=== with a parameter', () => { let t = 0; for (let i = 0; i < N / 4; i++) t += find(w, "delta"); return t; }],
  ['char of a string, === char', () => { let t = 0; for (let i = 0; i < N; i++) { if (s[i & 7] === s[(i + 1) & 7]) t++; } return t; }],
  ['char of a string, key', () => { let t = 0; for (let i = 0; i < N; i++) { t += c[s[i & 7]]; } return t; }],
  ['object key, write', () => { let t = 0; for (let i = 0; i < N; i++) { o[w[i & 3]] = i; } return t; }],
  ['join', () => { let t = 0; for (let i = 0; i < N; i++) { t += ("[" + w[i & 3] + "]").length; } return t; }],
  ['char of a string, <', () => { let t = 0; for (let i = 0; i < N; i++) { if (s[i & 7] < "c") t++; } return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 100; r++) sink += f();
  let b = 1e9; const end = performance.now() + 150;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(40) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
