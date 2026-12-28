// perry-test: run-timeout=100
import { execSync } from "node:child_process";
import { readlinkSync } from "node:fs";
// One spread form per run: SPREAD=<form> SPREADS=<count> runs it, and the plain start counts the
// instructions of every form with cachegrind, in a second process of the same executable.
const o = { b: 2 };
let sink = 0;
function literal(n: number): void { for (let i = 0; i < n; i++) { const c = i % 2 === 0; const r: any = { a: 1, ...(c && { b: 2 }) }; sink += r.a; } }
function outside(n: number): void { for (let i = 0; i < n; i++) { const c = i % 2 === 0; const r: any = { a: 1, ...(c && o) }; sink += r.a; } }
function always(n: number): void { for (let i = 0; i < n; i++) { const r: any = { a: 1, ...o }; sink += r.a; } }
const forms: [string, string, (n: number) => void][] = [
  ["literal", "{a: 1, ...(c && {b: 2})}", literal],
  ["outside", "{a: 1, ...(c && o)}", outside],
  ["always", "{a: 1, ...o}", always],
];
const wanted = process.env.SPREAD;
if (wanted) {
  forms.find(([key]) => key === wanted)![2](Number(process.env.SPREADS));
  if (sink === 0.5) console.log(sink);
} else {
  const exe = readlinkSync("/proc/" + process.pid + "/exe");
  if (!exe.endsWith("/node")) {
    execSync("command -v valgrind || (sudo apt-get update && sudo apt-get install -y valgrind) > /tmp/apt.txt 2>&1", { encoding: "utf8" });
    const count = (key: string, n: number): number => {
      const text = String(execSync("SPREAD=" + key + " SPREADS=" + n + " valgrind --tool=cachegrind --cache-sim=no --cachegrind-out-file=/dev/null " + exe + " 2>&1 || true", { encoding: "utf8" }));
      const m = text.match(/I\s+refs:\s+([\d,]+)/);
      if (!m) { console.log(text.slice(-1500)); return NaN; }
      return Number(m[1].replaceAll(",", ""));
    };
    for (const [key, name] of forms) {
      console.log(name.padEnd(34) + ((count(key, 600000) - count(key, 200000)) / 400000).toFixed(2));
    }
  }
}
