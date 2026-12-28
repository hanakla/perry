// perry-test: run-timeout=100
const N = 2000; let sink = 0; const nums: number[] = []; const short: string[] = []; const long: string[] = [];
for (let i = 0; i < N; i++) { nums.push(i); short.push(["x", "yz", "s"][i % 3]); long.push("name-of-" + (i % 50)); }
const cases: [string, () => number][] = [
  ["a${i % 10}", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${i % 10}`.length; return t; }],
  ["abcd${i % 10}", () => { let t = 0; for (let i = 0; i < N; i++) t += `abcd${i % 10}`.length; return t; }],
  ["a${-(i % 1000)}", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${-(i % 1000)}`.length; return t; }],
  ["ab${i} mixed fit", () => { let t = 0; for (let i = 0; i < N; i++) t += `ab${i}`.length; return t; }],
  ["i + px", () => { let t = 0; for (let i = 0; i < N; i++) t += (i + "px").length; return t; }],
  ["${i % 10}${i % 7}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${i % 10}${i % 7}`.length; return t; }],
  ["${i % 10}${short}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${i % 10}${short[i]}`.length; return t; }],
  ["a${short}", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${short[i]}`.length; return t; }],
  ["${short}b", () => { let t = 0; for (let i = 0; i < N; i++) t += `${short[i]}b`.length; return t; }],
  ["a${long}", () => { let t = 0; for (let i = 0; i < N; i++) t += `a${long[i]}`.length; return t; }],
  ["${i}${i + 1}", () => { let t = 0; for (let i = 0; i < N; i++) t += `${i}${i + 1}`.length; return t; }],
  ["a + i", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a" + i).length; return t; }],
  ["key-of-item- + i", () => { let t = 0; for (let i = 0; i < N; i++) t += ("key-of-item-" + i).length; return t; }],
  ["key-of-item-${i}", () => { let t = 0; for (let i = 0; i < N; i++) t += `key-of-item-${i}`.length; return t; }],
  ["${i}-of-the-items", () => { let t = 0; for (let i = 0; i < N; i++) t += `${i}-of-the-items`.length; return t; }],
  ["40 characters + i", () => { let t = 0; for (let i = 0; i < N; i++) t += ("a-prefix-of-exactly-forty-characters-ok-" + i).length; return t; }],
];
for (const [name, f] of cases) {
  for (let r = 0; r < 200; r++) sink += f();
  let b = 1e9; const end = performance.now() + 400;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(28) + b.toFixed(2));
}
if (sink === 0.5) console.log(sink + nums.length);
