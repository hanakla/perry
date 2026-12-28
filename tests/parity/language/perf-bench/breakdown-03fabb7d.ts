// perry-test: run-timeout=100
// Where the time of `t += o[i]` goes: the loop, `o.length`, `o[i]`, and both.
const N = 1000;
const box: any = JSON.parse("{}");
box.array = JSON.parse(JSON.stringify(Array.from({ length: N }, (_, i) => i)));
box.bytes = new Uint8Array(N).fill(3);
box.floats = new Float64Array(N).fill(1.5);
box.text = "abcdefghij".repeat(N / 10);
box.n = N;
box.f = (v: any) => v + 1;

function loop(n: any): any { let t = 0; for (let i = 0; i < n; i++) t += i; return t; }
function call(n: any, f: any): any { let t = 0; for (let i = 0; i < n; i++) t += f(i); return t; }
function arrayLength(o: any): any { let t = 0; for (let i = 0; i < o.length; i++) t += i; return t; }
function arrayRead(o: any, n: any): any { let t = 0; for (let i = 0; i < n; i++) t += o[i]; return t; }
function arrayBoth(o: any): any { let t = 0; for (let i = 0; i < o.length; i++) t += o[i]; return t; }
function arrayCall(o: any, f: any): any { let t = 0; for (let i = 0; i < o.length; i++) t += f(o[i]); return t; }
function bytesLength(o: any): any { let t = 0; for (let i = 0; i < o.length; i++) t += i; return t; }
function bytesRead(o: any, n: any): any { let t = 0; for (let i = 0; i < n; i++) t += o[i]; return t; }
function bytesBoth(o: any): any { let t = 0; for (let i = 0; i < o.length; i++) t += o[i]; return t; }
function floatsRead(o: any, n: any): any { let t = 0; for (let i = 0; i < n; i++) t += o[i]; return t; }
function floatsBoth(o: any): any { let t = 0; for (let i = 0; i < o.length; i++) t += o[i]; return t; }
function textLength(o: any): any { let t = 0; for (let i = 0; i < o.length; i++) t += i; return t; }
function textRead(o: any, n: any): any { let t = 0; for (let i = 0; i < n; i++) if (o[i]) t++; return t; }
function textBoth(o: any): any { let t = 0; for (let i = 0; i < o.length; i++) if (o[i] === "a") t++; return t; }

const cases: [string, () => any][] = [
  ["loop", () => loop(box.n)],
  ["loop + call", () => call(box.n, box.f)],
  ["array: o.length", () => arrayLength(box.array)],
  ["array: o[i]", () => arrayRead(box.array, box.n)],
  ["array: both", () => arrayBoth(box.array)],
  ["array: both + call", () => arrayCall(box.array, box.f)],
  ["Uint8Array: o.length", () => bytesLength(box.bytes)],
  ["Uint8Array: o[i]", () => bytesRead(box.bytes, box.n)],
  ["Uint8Array: both", () => bytesBoth(box.bytes)],
  ["Float64Array: o[i]", () => floatsRead(box.floats, box.n)],
  ["Float64Array: both", () => floatsBoth(box.floats)],
  ["string: o.length", () => textLength(box.text)],
  ["string: o[i]", () => textRead(box.text, box.n)],
  ["string: both", () => textBoth(box.text)],
];
let sink = 0;
for (const [name, f] of cases) {
  for (let i = 0; i < 300; i++) sink += Number(f());
  let best = 1e9;
  for (let r = 0; r < 12; r++) {
    const t = performance.now();
    for (let i = 0; i < 300; i++) sink += Number(f());
    best = Math.min(best, ((performance.now() - t) / 300) * 1e6 / N);
  }
  console.log(name.padEnd(26) + best.toFixed(2));
}
console.log("sink " + (sink === 0.5));
