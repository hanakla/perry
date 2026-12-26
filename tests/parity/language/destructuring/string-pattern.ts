// An array pattern over a string: one code point per element. A computed member
// or `Object.defineProperty` anywhere in the program selects the iterator steps
// for every pattern, so this file has neither.
const show = (label: string, ...values: unknown[]): void => console.log(label, ...values);
const units = (value: any): string => {
  if (typeof value !== "string") return String(value);
  const out: string[] = [];
  for (let i = 0; i < value.length; i++) out.push(value.charCodeAt(i).toString(16));
  return `${out.join("+")}/${value.length}`;
};

function read(source: any): string {
  let a: any, b: any, c: any;
  [a, , b, c = "none"] = source;
  const [d = 1, e = 2] = source;
  return [a, b, c, d, e].map(units).join(" ");
}
const tail = ["t", "ail"].join("");
let built = "";
for (let i = 0; i < 3; i++) built += `${i}é`;
show("short", read(""), "|", read("x"), "|", read("xy"), "|", read("abcde"));
show("heap", read("abcdefghij" + tail), "|", read(built), "|", read(tail + built));
show("long", read("abcdefgh".repeat(100)), "|", read("é€😀".repeat(200)));
show("wide", read("é"), "|", read("a€b"), "|", read("😀"), "|", read("a😀b😀c"), "|", read("e\u0301\0z"));
show("lone", read("\ud83d"), "|", read("a\ude00\ud83db"), "|", read("abcd\ud83d"), "|", read("\ud83d\ud83d\ude00"));
show("object", read(new String("ab")), "|", read(new String("😀")));

// The elements are ordinary strings.
const [high, low] = "\ud83d-\ude00".split("-").map((s) => { const [unit] = s; return unit; });
show("joined", units(high + low), high.isWellFormed(), (high + low).isWellFormed());
const [first, second] = "é€";
const seen = new Map<any, number>([["é", 1], ["€", 2]]);
show("equal", first === "é", second === "ab€".charAt(2), seen.get(first), seen.get(second), { é: 3 }[first as "é"]);
show("methods", first.toUpperCase(), first.normalize("NFD").length, JSON.stringify([first, second]), first < second);

function typed(source: string): string {
  const [a = "none", b = "none"] = source;
  return a + b;
}
show("typed", typed(""), typed("x"), typed("xyz"));
const [p = 1, q = 2] = "xy";
show("literal", p, q);
const calls: string[] = [];
const fallback = (): string => { calls.push("called"); return "default"; };
const [r = fallback(), s = fallback(), t = "end"] = "r" as any;
show("default", r, s, t, calls.length);
const [head, ...rest] = "a😀b";
show("rest", head, rest);
