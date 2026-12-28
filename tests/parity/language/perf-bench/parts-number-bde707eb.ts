// perry-test: run-timeout=100
// Generated: int, big, fraction in every count of parts.
const N = 1000; let sink = 0;
const fill = <T>(make: (i: number) => T): T[] => Array.from({ length: N }, (_, i) => make(i));
const texts = (n: number): string[] => fill((i) => ("abcdefghijklmnopqrstuvwxyz".repeat(12) + i).slice(-n));
const run = (cases: [string, number, () => number][]): void => {
  for (const [name, operations, f] of cases) {
    for (let r = 0; r < 60; r++) sink += f();
    let best = 1e9; const end = performance.now() + 120;
    while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 5; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 5 * 1e6 / operations); }
    console.log(name.padEnd(52) + best.toFixed(2));
  }
  if (sink === 0.5) console.log(sink);
};
const intA = fill((i) => i * 7);
const intB = fill((i) => i * 7);
const intC = fill((i) => i * 7);
const intD = fill((i) => i * 7);
const bigA = fill((i) => 1000000 + i * 37);
const bigB = fill((i) => 1000000 + i * 37);
const bigC = fill((i) => 1000000 + i * 37);
const bigD = fill((i) => 1000000 + i * 37);
const fractionA = fill((i) => i * 1.37 + 0.5);
const fractionB = fill((i) => i * 1.37 + 0.5);
const fractionC = fill((i) => i * 1.37 + 0.5);
const fractionD = fill((i) => i * 1.37 + 0.5);
run([
  ['int 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + intA[i]).length; return t; }],
  ['int 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + intA[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['int 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${intA[i]}`).length; return t; }],
  ['int 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${intA[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['int 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + intA[i] + ";").length; return t; }],
  ['int 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + intA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['int 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${intA[i]};`).length; return t; }],
  ['int 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${intA[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['int 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + intA[i] + "," + intB[i] + ";").length; return t; }],
  ['int 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + intA[i] + "," + intB[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['int 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${intA[i]},${intB[i]};`).length; return t; }],
  ['int 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${intA[i]},${intB[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['int 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + intA[i] + "," + intB[i] + "," + intC[i] + "," + intD[i] + ";").length; return t; }],
  ['int 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + intA[i] + "," + intB[i] + "," + intC[i] + "," + intD[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['int 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${intA[i]},${intB[i]},${intC[i]},${intD[i]};`).length; return t; }],
  ['int 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${intA[i]},${intB[i]},${intC[i]},${intD[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['int value first + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (intA[i] + ";").length; return t; }],
  ['int value first + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = intA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['big 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + bigA[i]).length; return t; }],
  ['big 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + bigA[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['big 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${bigA[i]}`).length; return t; }],
  ['big 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${bigA[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['big 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + bigA[i] + ";").length; return t; }],
  ['big 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + bigA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['big 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${bigA[i]};`).length; return t; }],
  ['big 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${bigA[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['big 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + bigA[i] + "," + bigB[i] + ";").length; return t; }],
  ['big 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + bigA[i] + "," + bigB[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['big 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${bigA[i]},${bigB[i]};`).length; return t; }],
  ['big 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${bigA[i]},${bigB[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['big 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + bigA[i] + "," + bigB[i] + "," + bigC[i] + "," + bigD[i] + ";").length; return t; }],
  ['big 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + bigA[i] + "," + bigB[i] + "," + bigC[i] + "," + bigD[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['big 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${bigA[i]},${bigB[i]},${bigC[i]},${bigD[i]};`).length; return t; }],
  ['big 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${bigA[i]},${bigB[i]},${bigC[i]},${bigD[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['big value first + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (bigA[i] + ";").length; return t; }],
  ['big value first + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = bigA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['fraction 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + fractionA[i]).length; return t; }],
  ['fraction 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + fractionA[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['fraction 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${fractionA[i]}`).length; return t; }],
  ['fraction 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${fractionA[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['fraction 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + fractionA[i] + ";").length; return t; }],
  ['fraction 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + fractionA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['fraction 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${fractionA[i]};`).length; return t; }],
  ['fraction 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${fractionA[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['fraction 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + fractionA[i] + "," + fractionB[i] + ";").length; return t; }],
  ['fraction 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + fractionA[i] + "," + fractionB[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['fraction 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${fractionA[i]},${fractionB[i]};`).length; return t; }],
  ['fraction 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${fractionA[i]},${fractionB[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['fraction 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + fractionA[i] + "," + fractionB[i] + "," + fractionC[i] + "," + fractionD[i] + ";").length; return t; }],
  ['fraction 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + fractionA[i] + "," + fractionB[i] + "," + fractionC[i] + "," + fractionD[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['fraction 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${fractionA[i]},${fractionB[i]},${fractionC[i]},${fractionD[i]};`).length; return t; }],
  ['fraction 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${fractionA[i]},${fractionB[i]},${fractionC[i]},${fractionD[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['fraction value first + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (fractionA[i] + ";").length; return t; }],
  ['fraction value first + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = fractionA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
]);
