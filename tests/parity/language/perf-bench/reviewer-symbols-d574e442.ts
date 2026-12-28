// perry-test: run-timeout=100
const tag = Symbol("tag");
const e: any = new Error("x");
e[tag] = 1;
const d: any = new Date(0);
d[tag] = 2;
console.log(Object.getOwnPropertySymbols({ ...e }).length, Object.getOwnPropertySymbols({ a: 1, ...d }).length); // 1 1
console.log(Object.getOwnPropertySymbols(Object.assign({}, e)).length); // 1
