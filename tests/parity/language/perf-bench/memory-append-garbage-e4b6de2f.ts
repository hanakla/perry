// perry-test: run-timeout=100
// memory-append.ts with one short-lived string for every append: the collector runs more often.
import { readFileSync } from "node:fs";
let s = "", seen = 0; for (let i = 0; i < 3_000_000; i++) { s += i + ","; const t = "number " + i; seen += t.charCodeAt(7); } if (s.charCodeAt(5) === 1) console.log(s.length, seen);
const peak = readFileSync("/proc/self/status", "utf8").split("\n").find((l) => l.startsWith("VmHWM"))!;
console.log("memory-append-garbage MB", Math.round(Number(peak.replace(/[^0-9]/g, "")) / 1024));
