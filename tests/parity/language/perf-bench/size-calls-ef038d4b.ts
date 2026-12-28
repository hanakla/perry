// perry-test: run-timeout=100
// A program that only calls a method of a Map.
const pick = (x: any): any => x;
const m = pick(new Map([[1, 2]])); let n = 0;
m.forEach((v: any) => { n += v; });
console.log("calls", n);
