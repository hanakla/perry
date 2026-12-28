// perry-test: run-timeout=100
// the largest resident memory of a program that grows 500 lists of 10,000 numbers side by side
import { readFileSync } from "node:fs";
const lists: number[][] = []; for (let k = 0; k < 500; k++) lists.push([]);
for (let i = 0; i < 10000; i++) for (let k = 0; k < 500; k++) lists[k].push(i);
console.log("500 lists of 10,000, max RSS in MB\t" + (Number(readFileSync("/proc/self/status", "utf8").split("VmHWM:")[1].split("kB")[0]) / 1024).toFixed(1));
if (lists.length === 5) console.log(lists);
