// perry-test: run-timeout=100
// The largest resident size, in MB.
import { readFileSync } from "node:fs";
let t = 0; for (let i = 0; i < 4_000_000; i++) t += `user-${i}:${i * 7}`.length; if (t === 1) console.log(t);
const peak = readFileSync("/proc/self/status", "utf8").split("\n").find((l) => l.startsWith("VmHWM"))!;
console.log("memory-dropped MB", Math.round(Number(peak.replace(/[^0-9]/g, "")) / 1024));
