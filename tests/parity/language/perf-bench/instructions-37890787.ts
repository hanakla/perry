// perry-test: run-timeout=100
import { execSync } from "node:child_process";
import { readlinkSync } from "node:fs";
// One form per run: FORM=<form> COPIES=<count> runs it. The plain start counts the instructions of
// every form with cachegrind, in a second process of the same executable.
const o = { b: 2, c: 3 };
const list = [1, 2];
const hidden: any = Object.defineProperty({ b: 2, c: 3 }, "h", { value: 0, enumerable: false });
const error: any = Object.assign(new Error("e"), { code: "E", errno: 1, syscall: "open", path: "/x" });
let sink = 0;
const forms: [string, string, (n: number) => void][] = [
  ["leading", "{...o}", (n) => { for (let i = 0; i < n; i++) { const r: any = { ...o }; sink += r.b; } }],
  ["prefix", "{a: 1, ...o}", (n) => { for (let i = 0; i < n; i++) { const r: any = { a: 1, ...o }; sink += r.b; } }],
  ["assign", "Object.assign({}, o)", (n) => { for (let i = 0; i < n; i++) { const r: any = Object.assign({}, o); sink += r.b; } }],
  ["hidden", "{a: 1, ...o}, o has a hidden key", (n) => { for (let i = 0; i < n; i++) { const r: any = { a: 1, ...hidden }; sink += r.b; } }],
  ["array", "{a: 1, ...array}", (n) => { for (let i = 0; i < n; i++) { const r: any = { a: 1, ...(list as any) }; sink += r[1]; } }],
  ["error", "{...error}, 4 properties", (n) => { for (let i = 0; i < n; i++) { const r: any = { ...error }; sink += r.errno; } }],
];
const wanted = process.env.FORM;
if (wanted) {
  forms.find(([key]) => key === wanted)![2](Number(process.env.COPIES));
  if (sink === 0.5) console.log(sink);
} else {
  const exe = readlinkSync("/proc/" + process.pid + "/exe");
  if (!exe.endsWith("/node")) {
    execSync("command -v valgrind || (sudo apt-get update && sudo apt-get install -y valgrind) > /tmp/apt.txt 2>&1", { encoding: "utf8" });
    const count = (key: string, n: number): number => {
      const text = String(execSync("FORM=" + key + " COPIES=" + n + " valgrind --tool=cachegrind --cache-sim=no --cachegrind-out-file=/dev/null " + exe + " 2>&1 || true", { encoding: "utf8" }));
      const m = text.match(/I\s+refs:\s+([\d,]+)/);
      if (!m) { console.log(text.slice(-1500)); return NaN; }
      return Number(m[1].replaceAll(",", ""));
    };
    for (const [key, name] of forms) console.log(name.padEnd(40) + ((count(key, 300000) - count(key, 100000)) / 200000).toFixed(2));
  }
}
