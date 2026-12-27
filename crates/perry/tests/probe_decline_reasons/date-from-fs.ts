import { statSync } from "node:fs";
const pick = (x: any): any => x;
console.log(typeof pick(statSync(".").mtime).getDay());
