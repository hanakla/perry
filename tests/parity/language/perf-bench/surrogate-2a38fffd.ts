// perry-test: run-timeout=100
const out: any[] = [];
for (const make of [() => new Map(), () => new Date(0), () => ({})] as (() => any)[]) for (const getter of [false, true]) {
  const m: any = make(); m["\ud800"] = 1; m.a = 2;
  if (getter) Object.defineProperty(m, "g", { enumerable: true, get() { return 3; } });
  out.push(Object.entries(m).map(([k, v]) => [k.charCodeAt(0), k.length, v]).join(), Object.keys(m).length);
}
console.log(out.join(" | "));
