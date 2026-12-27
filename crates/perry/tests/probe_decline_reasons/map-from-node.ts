import { getSystemErrorMap } from "node:util";
const pick = (x: any): any => x;
const m = pick(getSystemErrorMap()); let n = 0;
m.forEach(() => { n++; }); console.log(n > 0);
