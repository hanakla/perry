// perry-test: run-timeout=100
// The largest resident size, in MB.
import { readFileSync } from "node:fs";
const kept: string[] = []; for (let i = 0; i < 300_000; i++) kept.push(`user-${i}:${i * 7}`); let t = 0; for (const s of kept) t += s.charCodeAt(3); if (t === 1) console.log(t);
const peak = readFileSync("/proc/self/status", "utf8").split("\n").find((l) => l.startsWith("VmHWM"))!;
console.log("memory-kept MB", Math.round(Number(peak.replace(/[^0-9]/g, "")) / 1024));
