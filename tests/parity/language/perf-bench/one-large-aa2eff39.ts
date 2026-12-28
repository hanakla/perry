// perry-test: run-timeout=100
// the largest resident memory of a program that grows one list of 6,000,000 numbers
import { readFileSync } from "node:fs";
const l: number[] = []; for (let i = 0; i < 6000000; i++) l.push(i);
console.log("one list of 6,000,000, max RSS in MB\t" + (Number(readFileSync("/proc/self/status", "utf8").split("VmHWM:")[1].split("kB")[0]) / 1024).toFixed(1));
if (l.length === 5) console.log(l);
