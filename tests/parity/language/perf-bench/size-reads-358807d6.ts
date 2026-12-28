// perry-test: run-timeout=100
// The same program, which also reads the method as a value: its prototype is born.
const pick = (x: any): any => x;
const m = pick(new Map([[1, 2]])); let n = 0;
m.forEach((v: any) => { n += v; });
console.log("calls", n + (typeof m.forEach).length);
