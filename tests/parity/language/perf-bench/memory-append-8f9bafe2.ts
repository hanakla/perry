// perry-test: run-timeout=100
// The largest resident size, in MB.
import { readFileSync } from "node:fs";
let s = ""; for (let i = 0; i < 3_000_000; i++) s += i + ","; if (s.charCodeAt(5) === 1) console.log(s.length);
const peak = readFileSync("/proc/self/status", "utf8").split("\n").find((l) => l.startsWith("VmHWM"))!;
console.log("memory-append MB", Math.round(Number(peak.replace(/[^0-9]/g, "")) / 1024));
