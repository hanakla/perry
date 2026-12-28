// perry-test: run-timeout=100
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
const N = 1000;
const numbers: number[] = Array.from({ length: N }, (_, i) => i * 1.5);
const objects: { v: number }[] = Array.from({ length: N }, (_, i) => ({ v: i }));
const strings: string[] = Array.from({ length: N }, (_, i) => "s" + i);
const mixed: any[] = Array.from({ length: N }, (_, i) => (i % 3 === 0 ? i : i % 3 === 1 ? "s" + i : { v: i }));
const holey: any[] = Array.from({ length: N }, (_, i) => i);
for (let i = 0; i < N; i += 10) delete holey[i];
const four: number[] = [1, 2, 3, 4];
const globalNumbers: number[] = Array.from({ length: N }, (_, i) => i);
const globalAny: any[] = Array.from({ length: N }, (_, i) => ({ v: i }));

function readNumbers(a: number[]): number { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; }
function readObjects(a: { v: number }[]): number { let t = 0; for (let i = 0; i < a.length; i++) t += a[i].v; return t; }
function readStrings(a: string[]): number { let t = 0; for (let i = 0; i < a.length; i++) t += a[i].length; return t; }
function readAny(a: any[]): number { let t = 0; let last: any = 0; for (let i = 0; i < a.length; i++) { last = a[i]; if (last === undefined) t++; } return t + (last === undefined ? 1 : 0); }
let calls = 0;
function opaque(v: any): number { calls++; return typeof v === "number" ? v : 1; }
function readNumbersWithCall(a: number[]): number { let t = 0; for (let i = 0; i < a.length; i++) t += opaque(a[i]); return t; }
function readAnyWithCall(a: any[]): number { let t = 0; for (let i = 0; i < a.length; i++) t += opaque(a[i]); return t; }
function writeAnyWithCall(a: any[]): number { for (let i = 0; i < a.length; i++) a[i] = opaque(i); return a.length; }
function writeFresh(a: any[]): number { for (let i = 0; i < a.length; i++) a[i] = { v: i }; return a.length; }
function writeNumbers(a: number[]): number { for (let i = 0; i < a.length; i++) a[i] = i * 2 + 1; return a.length; }
function updateNumbers(a: number[]): number { for (let i = 0; i < a.length; i++) a[i] = a[i] + 1; return a.length; }
function writeObjects(a: { v: number }[], from: { v: number }[]): number { for (let i = 0; i < a.length; i++) a[i] = from[i]; return a.length; }
function writeStrings(a: string[], v: string): number { for (let i = 0; i < a.length; i++) a[i] = v; return a.length; }
function writeAny(a: any[], v: any): number { for (let i = 0; i < a.length; i++) a[i] = v; return a.length; }
function writeGlobalNumbers(): number { for (let i = 0; i < globalNumbers.length; i++) globalNumbers[i] = i * 2 + 1; return globalNumbers.length; }
function writeGlobalAny(v: any): number { for (let i = 0; i < globalAny.length; i++) globalAny[i] = v; return globalAny.length; }
function makeCapturedWriter(): (v: any) => number {
  const captured: any[] = Array.from({ length: N }, (_, i) => i);
  return (v: any): number => { for (let i = 0; i < captured.length; i++) captured[i] = v; return captured.length; };
}
const capturedWriter = makeCapturedWriter();
const target = objects.slice();
const stringTarget = strings.slice();
const anyTarget = mixed.slice();
const numberTarget = numbers.slice();
const numberTarget2 = numbers.slice();
const one = { v: 1 };

measure("read number[]", N, () => readNumbers(numbers));
measure("read object[]", N, () => readObjects(objects));
measure("read string[]", N, () => readStrings(strings));
measure("read any[] mixed", N, () => readAny(mixed));
measure("read any[] with holes", N, () => readAny(holey));
measure("read number[] of 4", 4 * 250, () => { let t = 0; for (let r = 0; r < 250; r++) t += readNumbers(four); return t; });
measure("read number[], call in body", N, () => readNumbersWithCall(numbers));
measure("read any[], call in body", N, () => readAnyWithCall(mixed));
measure("write any[] = call", N, () => writeAnyWithCall(anyTarget));
measure("write any[] = { v: i }", N, () => writeFresh(anyTarget));
measure("write number[] = i * 2 + 1", N, () => writeNumbers(numberTarget));
measure("write number[] = a[i] + 1", N, () => updateNumbers(numberTarget2));
measure("write object[] = from[i]", N, () => writeObjects(target, objects));
measure("write string[] = v", N, () => writeStrings(stringTarget, "x"));
measure("write any[] = object", N, () => writeAny(anyTarget, one));
measure("write any[] = number", N, () => writeAny(anyTarget, 7));
measure("write global number[]", N, () => writeGlobalNumbers());
measure("write global any[] = object", N, () => writeGlobalAny(one));
measure("write captured any[] = object", N, () => capturedWriter(one));
if (sink === 0.5) console.log(sink);
export {};
