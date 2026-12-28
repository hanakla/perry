// perry-test: run-timeout=100
// The programs of the rooting fixes: a getter and a setter allocate while the copy runs.
const churn = () => { const a: any[] = []; for (let i = 0; i < 600; i++) a.push({ i, s: "z" + i }); return a.length; };
let bad = 0;
for (let r = 0; r < 300; r++) {
  for (const make of [() => new Error("e"), () => new Date(0), () => new Map(), () => new Set()] as (() => any)[]) {
    const src = make(); src.plain = { v: r }; Object.defineProperty(src, "hot", { enumerable: true, get: churn }); src.text = "t" + r;
    const out: any = { ...src, tail: 7 };
    if (out.plain.v !== r || out.hot !== 600 || out.text !== "t" + r || out.tail !== 7) bad++;
    const target: any = { set text(v: string) { churn(); this.kept = v; } };
    Object.assign(target, src); if (target.kept !== "t" + r || target.plain.v !== r) bad++;
  }
}
console.log("bad", bad);
