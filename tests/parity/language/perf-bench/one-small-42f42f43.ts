// perry-test: run-timeout=100
// the largest resident memory of a program that grows one list of 95,000 numbers after another
import { readFileSync } from "node:fs";
let sink = 0;
for (let r = 0; r < 200; r++) { const l: number[] = []; for (let i = 0; i < 95000; i++) l.push(i); sink += l.length; }
console.log("one list of 95,000, max RSS in MB\t" + (Number(readFileSync("/proc/self/status", "utf8").split("VmHWM:")[1].split("kB")[0]) / 1024).toFixed(1));
if (sink === 0.5) console.log(sink);
