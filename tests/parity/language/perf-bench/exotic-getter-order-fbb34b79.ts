// perry-test: run-timeout=100
// Getters defined on a Date, an Error, a Map and a boxed String, in the order b, 5, 1.
const out: string[] = [];
for (const o of [new Date(0), new Error("e"), new Map(), new String("x")] as any[]) {
  const log: string[] = [];
  for (const k of ["b", "5", "1"]) Object.defineProperty(o, k, { enumerable: true, configurable: true, get() { log.push(k); return k; } });
  const copy = { head: 1, ...o };
  out.push(log.join(""));
}
console.log(out.join(" "));
