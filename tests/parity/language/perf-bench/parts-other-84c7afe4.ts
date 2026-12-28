// perry-test: run-timeout=100
// Generated: boolean, null, object, mixed in every count of parts.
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
const booleanA = fill((i) => i % 3 === 0);
const booleanB = fill((i) => i % 3 === 0);
const booleanC = fill((i) => i % 3 === 0);
const booleanD = fill((i) => i % 3 === 0);
const nullA = fill((i): any => (i % 2 ? null : undefined));
const nullB = fill((i): any => (i % 2 ? null : undefined));
const nullC = fill((i): any => (i % 2 ? null : undefined));
const nullD = fill((i): any => (i % 2 ? null : undefined));
const objectA = fill((i): any => ({ toString: () => "o" + (i % 50) }));
const objectB = fill((i): any => ({ toString: () => "o" + (i % 50) }));
const objectC = fill((i): any => ({ toString: () => "o" + (i % 50) }));
const objectD = fill((i): any => ({ toString: () => "o" + (i % 50) }));
const mixedA = fill((i): any => (i % 4 === 0 ? i : i % 4 === 1 ? "t" + i : i % 4 === 2 ? i * 0.5 : i % 8 === 3));
const mixedB = fill((i): any => (i % 4 === 0 ? i : i % 4 === 1 ? "t" + i : i % 4 === 2 ? i * 0.5 : i % 8 === 3));
const mixedC = fill((i): any => (i % 4 === 0 ? i : i % 4 === 1 ? "t" + i : i % 4 === 2 ? i * 0.5 : i % 8 === 3));
const mixedD = fill((i): any => (i % 4 === 0 ? i : i % 4 === 1 ? "t" + i : i % 4 === 2 ? i * 0.5 : i % 8 === 3));
run([
  ['boolean 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + booleanA[i]).length; return t; }],
  ['boolean 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + booleanA[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['boolean 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${booleanA[i]}`).length; return t; }],
  ['boolean 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${booleanA[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['boolean 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + booleanA[i] + ";").length; return t; }],
  ['boolean 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + booleanA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['boolean 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${booleanA[i]};`).length; return t; }],
  ['boolean 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${booleanA[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['boolean 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + booleanA[i] + "," + booleanB[i] + ";").length; return t; }],
  ['boolean 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + booleanA[i] + "," + booleanB[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['boolean 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${booleanA[i]},${booleanB[i]};`).length; return t; }],
  ['boolean 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${booleanA[i]},${booleanB[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['boolean 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + booleanA[i] + "," + booleanB[i] + "," + booleanC[i] + "," + booleanD[i] + ";").length; return t; }],
  ['boolean 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + booleanA[i] + "," + booleanB[i] + "," + booleanC[i] + "," + booleanD[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['boolean 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${booleanA[i]},${booleanB[i]},${booleanC[i]},${booleanD[i]};`).length; return t; }],
  ['boolean 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${booleanA[i]},${booleanB[i]},${booleanC[i]},${booleanD[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['boolean value first + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (booleanA[i] + ";").length; return t; }],
  ['boolean value first + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = booleanA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['null 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + nullA[i]).length; return t; }],
  ['null 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + nullA[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['null 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${nullA[i]}`).length; return t; }],
  ['null 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${nullA[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['null 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + nullA[i] + ";").length; return t; }],
  ['null 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + nullA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['null 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${nullA[i]};`).length; return t; }],
  ['null 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${nullA[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['null 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + nullA[i] + "," + nullB[i] + ";").length; return t; }],
  ['null 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + nullA[i] + "," + nullB[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['null 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${nullA[i]},${nullB[i]};`).length; return t; }],
  ['null 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${nullA[i]},${nullB[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['null 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + nullA[i] + "," + nullB[i] + "," + nullC[i] + "," + nullD[i] + ";").length; return t; }],
  ['null 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + nullA[i] + "," + nullB[i] + "," + nullC[i] + "," + nullD[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['null 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${nullA[i]},${nullB[i]},${nullC[i]},${nullD[i]};`).length; return t; }],
  ['null 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${nullA[i]},${nullB[i]},${nullC[i]},${nullD[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['null value first + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (nullA[i] + ";").length; return t; }],
  ['null value first + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = nullA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['object 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + objectA[i]).length; return t; }],
  ['object 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + objectA[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['object 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${objectA[i]}`).length; return t; }],
  ['object 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${objectA[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['object 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + objectA[i] + ";").length; return t; }],
  ['object 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + objectA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['object 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${objectA[i]};`).length; return t; }],
  ['object 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${objectA[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['object 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + objectA[i] + "," + objectB[i] + ";").length; return t; }],
  ['object 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + objectA[i] + "," + objectB[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['object 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${objectA[i]},${objectB[i]};`).length; return t; }],
  ['object 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${objectA[i]},${objectB[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['object 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + objectA[i] + "," + objectB[i] + "," + objectC[i] + "," + objectD[i] + ";").length; return t; }],
  ['object 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + objectA[i] + "," + objectB[i] + "," + objectC[i] + "," + objectD[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['object 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${objectA[i]},${objectB[i]},${objectC[i]},${objectD[i]};`).length; return t; }],
  ['object 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${objectA[i]},${objectB[i]},${objectC[i]},${objectD[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['object value first + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (objectA[i] + ";").length; return t; }],
  ['object value first + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = objectA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['mixed 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + mixedA[i]).length; return t; }],
  ['mixed 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + mixedA[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['mixed 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${mixedA[i]}`).length; return t; }],
  ['mixed 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${mixedA[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['mixed 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + mixedA[i] + ";").length; return t; }],
  ['mixed 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + mixedA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['mixed 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${mixedA[i]};`).length; return t; }],
  ['mixed 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${mixedA[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['mixed 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + mixedA[i] + "," + mixedB[i] + ";").length; return t; }],
  ['mixed 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + mixedA[i] + "," + mixedB[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['mixed 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${mixedA[i]},${mixedB[i]};`).length; return t; }],
  ['mixed 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${mixedA[i]},${mixedB[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['mixed 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + mixedA[i] + "," + mixedB[i] + "," + mixedC[i] + "," + mixedD[i] + ";").length; return t; }],
  ['mixed 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + mixedA[i] + "," + mixedB[i] + "," + mixedC[i] + "," + mixedD[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['mixed 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${mixedA[i]},${mixedB[i]},${mixedC[i]},${mixedD[i]};`).length; return t; }],
  ['mixed 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${mixedA[i]},${mixedB[i]},${mixedC[i]},${mixedD[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['mixed value first + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (mixedA[i] + ";").length; return t; }],
  ['mixed value first + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = mixedA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
]);
