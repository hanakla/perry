// perry-test: run-timeout=100
// Generated: short, text30, text200, kana in every count of parts.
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
const shortA = texts(5);
const shortB = texts(5);
const shortC = texts(5);
const shortD = texts(5);
const shortE = shortA;
const text30A = texts(30);
const text30B = texts(30);
const text30C = texts(30);
const text30D = texts(30);
const text30E = text30A;
const text200A = texts(200);
const text200B = texts(200);
const text200C = texts(200);
const text200D = texts(200);
const text200E = text200A;
const kanaA = fill((i) => "日本語" + (i % 50));
const kanaB = fill((i) => "日本語" + (i % 50));
const kanaC = fill((i) => "日本語" + (i % 50));
const kanaD = fill((i) => "日本語" + (i % 50));
const kanaE = kanaA;
run([
  ['short 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + shortA[i]).length; return t; }],
  ['short 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + shortA[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${shortA[i]}`).length; return t; }],
  ['short 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${shortA[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + shortA[i] + ";").length; return t; }],
  ['short 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + shortA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${shortA[i]};`).length; return t; }],
  ['short 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${shortA[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + shortA[i] + "," + shortB[i] + ";").length; return t; }],
  ['short 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + shortA[i] + "," + shortB[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${shortA[i]},${shortB[i]};`).length; return t; }],
  ['short 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${shortA[i]},${shortB[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + shortA[i] + "," + shortB[i] + "," + shortC[i] + "," + shortD[i] + ";").length; return t; }],
  ['short 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + shortA[i] + "," + shortB[i] + "," + shortC[i] + "," + shortD[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${shortA[i]},${shortB[i]},${shortC[i]},${shortD[i]};`).length; return t; }],
  ['short 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${shortA[i]},${shortB[i]},${shortC[i]},${shortD[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 2 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (shortA[i] + shortB[i]).length; return t; }],
  ['short 2 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = shortA[i] + shortB[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 3 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (shortA[i] + shortB[i] + shortC[i]).length; return t; }],
  ['short 3 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = shortA[i] + shortB[i] + shortC[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 5 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (shortA[i] + shortB[i] + shortC[i] + shortD[i] + shortE[i]).length; return t; }],
  ['short 5 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = shortA[i] + shortB[i] + shortC[i] + shortD[i] + shortE[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['short 2 values ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`${shortA[i]}${shortB[i]}`).length; return t; }],
  ['short 2 values ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `${shortA[i]}${shortB[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + text30A[i]).length; return t; }],
  ['text30 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + text30A[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${text30A[i]}`).length; return t; }],
  ['text30 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${text30A[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + text30A[i] + ";").length; return t; }],
  ['text30 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + text30A[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${text30A[i]};`).length; return t; }],
  ['text30 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${text30A[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + text30A[i] + "," + text30B[i] + ";").length; return t; }],
  ['text30 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + text30A[i] + "," + text30B[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${text30A[i]},${text30B[i]};`).length; return t; }],
  ['text30 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${text30A[i]},${text30B[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + text30A[i] + "," + text30B[i] + "," + text30C[i] + "," + text30D[i] + ";").length; return t; }],
  ['text30 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + text30A[i] + "," + text30B[i] + "," + text30C[i] + "," + text30D[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${text30A[i]},${text30B[i]},${text30C[i]},${text30D[i]};`).length; return t; }],
  ['text30 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${text30A[i]},${text30B[i]},${text30C[i]},${text30D[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 2 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (text30A[i] + text30B[i]).length; return t; }],
  ['text30 2 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = text30A[i] + text30B[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 3 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (text30A[i] + text30B[i] + text30C[i]).length; return t; }],
  ['text30 3 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = text30A[i] + text30B[i] + text30C[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 5 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (text30A[i] + text30B[i] + text30C[i] + text30D[i] + text30E[i]).length; return t; }],
  ['text30 5 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = text30A[i] + text30B[i] + text30C[i] + text30D[i] + text30E[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text30 2 values ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`${text30A[i]}${text30B[i]}`).length; return t; }],
  ['text30 2 values ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `${text30A[i]}${text30B[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + text200A[i]).length; return t; }],
  ['text200 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + text200A[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${text200A[i]}`).length; return t; }],
  ['text200 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${text200A[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + text200A[i] + ";").length; return t; }],
  ['text200 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + text200A[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${text200A[i]};`).length; return t; }],
  ['text200 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${text200A[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + text200A[i] + "," + text200B[i] + ";").length; return t; }],
  ['text200 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + text200A[i] + "," + text200B[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${text200A[i]},${text200B[i]};`).length; return t; }],
  ['text200 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${text200A[i]},${text200B[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + text200A[i] + "," + text200B[i] + "," + text200C[i] + "," + text200D[i] + ";").length; return t; }],
  ['text200 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + text200A[i] + "," + text200B[i] + "," + text200C[i] + "," + text200D[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${text200A[i]},${text200B[i]},${text200C[i]},${text200D[i]};`).length; return t; }],
  ['text200 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${text200A[i]},${text200B[i]},${text200C[i]},${text200D[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 2 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (text200A[i] + text200B[i]).length; return t; }],
  ['text200 2 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = text200A[i] + text200B[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 3 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (text200A[i] + text200B[i] + text200C[i]).length; return t; }],
  ['text200 3 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = text200A[i] + text200B[i] + text200C[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 5 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (text200A[i] + text200B[i] + text200C[i] + text200D[i] + text200E[i]).length; return t; }],
  ['text200 5 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = text200A[i] + text200B[i] + text200C[i] + text200D[i] + text200E[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['text200 2 values ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`${text200A[i]}${text200B[i]}`).length; return t; }],
  ['text200 2 values ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `${text200A[i]}${text200B[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 2 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + kanaA[i]).length; return t; }],
  ['kana 2 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + kanaA[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 2 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${kanaA[i]}`).length; return t; }],
  ['kana 2 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${kanaA[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 3 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + kanaA[i] + ";").length; return t; }],
  ['kana 3 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + kanaA[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 3 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${kanaA[i]};`).length; return t; }],
  ['kana 3 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${kanaA[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 5 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + kanaA[i] + "," + kanaB[i] + ";").length; return t; }],
  ['kana 5 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + kanaA[i] + "," + kanaB[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 5 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${kanaA[i]},${kanaB[i]};`).length; return t; }],
  ['kana 5 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${kanaA[i]},${kanaB[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 9 parts + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += ("k" + kanaA[i] + "," + kanaB[i] + "," + kanaC[i] + "," + kanaD[i] + ";").length; return t; }],
  ['kana 9 parts + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = "k" + kanaA[i] + "," + kanaB[i] + "," + kanaC[i] + "," + kanaD[i] + ";"; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 9 parts ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`k${kanaA[i]},${kanaB[i]},${kanaC[i]},${kanaD[i]};`).length; return t; }],
  ['kana 9 parts ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `k${kanaA[i]},${kanaB[i]},${kanaC[i]},${kanaD[i]};`; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 2 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (kanaA[i] + kanaB[i]).length; return t; }],
  ['kana 2 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = kanaA[i] + kanaB[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 3 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (kanaA[i] + kanaB[i] + kanaC[i]).length; return t; }],
  ['kana 3 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = kanaA[i] + kanaB[i] + kanaC[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 5 values + dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (kanaA[i] + kanaB[i] + kanaC[i] + kanaD[i] + kanaE[i]).length; return t; }],
  ['kana 5 values + read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = kanaA[i] + kanaB[i] + kanaC[i] + kanaD[i] + kanaE[i]; t += s.charCodeAt(s.length >> 1); } return t; }],
  ['kana 2 values ` dropped', N, () => { let t = 0; for (let i = 0; i < N; i++) t += (`${kanaA[i]}${kanaB[i]}`).length; return t; }],
  ['kana 2 values ` read', N, () => { let t = 0; for (let i = 0; i < N; i++) { const s = `${kanaA[i]}${kanaB[i]}`; t += s.charCodeAt(s.length >> 1); } return t; }],
]);
