// perry-test: run-timeout=100
// The forms of a string that grows, and lines of common programs.
const N = 1000; let sink = 0;
const fill = <T>(make: (i: number) => T): T[] => Array.from({ length: N }, (_, i) => make(i));
const texts = (n: number): string[] => fill((i) => ("abcdefghijklmnopqrstuvwxyz".repeat(12) + i).slice(-n));
const run = (cases: [string, number, () => number][]): void => {
  for (const [name, operations, f] of cases) {
    for (let r = 0; r < 60; r++) sink += f();
    let best = 1e9; const end = performance.now() + 120;
    while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 5; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 5 * 1e6 / operations); }
    console.log(name.padEnd(52) + best.toFixed(2));
  }
  if (sink === 0.5) console.log(sink);
};

type Row = { id: number; name: string; price: number; active: boolean; note: string | null };
const rows: Row[] = JSON.parse(JSON.stringify(fill((i) => ({ id: i, name: "user-" + i, price: i * 1.25, active: i % 3 === 0, note: i % 5 ? "note " + i : null }))));
const names = texts(6), words = texts(12), kana = fill((i) => "名" + (i % 50)), numbers = fill((i) => i * 7);
const line = "the quick <b>brown</b> fox & \"friends\" jump over the lazy dog. ".repeat(4);
const at = (s: string): number => s.charCodeAt(s.length >> 1);
run([
  ["append s += char", N, () => { let s = ""; for (let i = 0; i < N; i++) s += "x"; return at(s); }],
  ["append s += string[i]", N, () => { let s = ""; for (let i = 0; i < N; i++) s += names[i]; return at(s); }],
  ["append s += kana[i]", N, () => { let s = ""; for (let i = 0; i < N; i++) s += kana[i]; return at(s); }],
  ["append s += number[i]", N, () => { let s = ""; for (let i = 0; i < N; i++) s += numbers[i]; return at(s); }],
  ["append s = s + a + b", N, () => { let s = ""; for (let i = 0; i < N; i++) s = s + names[i] + words[i]; return at(s); }],
  ["append s = s + a + literal", N, () => { let s = ""; for (let i = 0; i < N; i++) s = s + names[i] + ","; return at(s); }],
  ["append s = s + number + literal", N, () => { let s = ""; for (let i = 0; i < N; i++) s = s + numbers[i] + ","; return at(s); }],
  ["append s += a + b", N, () => { let s = ""; for (let i = 0; i < N; i++) s += names[i] + ","; return at(s); }],
  ["append s += `${a},${n};`", N, () => { let s = ""; for (let i = 0; i < N; i++) s += `${names[i]},${numbers[i]};`; return at(s); }],
  ["append 8 times s += string[i], read", N, () => { let t = 0; for (let j = 0; j < N; j += 8) { let s = ""; for (let i = j; i < j + 8 && i < N; i++) s += names[i]; t += at(s); } return t; }],
  ["append 8 times s += string[i], dropped", N, () => { let t = 0; for (let j = 0; j < N; j += 8) { let s = ""; for (let i = j; i < j + 8 && i < N; i++) s += names[i]; t += s.length; } return t; }],
  ["append 20000 times s += string[i]", 20000, () => { let s = ""; for (let i = 0; i < 20000; i++) s += names[i % N]; return at(s); }],
  ["append, the text is read every 100", N, () => { let s = "", t = 0; for (let i = 0; i < N; i++) { s += names[i]; if (i % 100 === 99) t += at(s); } return t; }],
  ["prepend s = a + s", N, () => { let s = ""; for (let i = 0; i < N; i++) s = names[i] + s; return at(s); }],
  ["CSV rows", N, () => { let s = ""; for (const r of rows) s += r.id + "," + r.name + "," + r.price + "," + r.active + "\n"; return at(s); }],
  ["CSV rows, template", N, () => { let s = ""; for (const r of rows) s += `${r.id},${r.name},${r.price},${r.active}\n`; return at(s); }],
  ["CSV rows, join", N, () => at(rows.map((r) => [r.id, r.name, r.price, r.active].join(",")).join("\n"))],
  ["JSON rows", N, () => { let s = "["; for (const r of rows) s += `{"id":${r.id},"name":"${r.name}","note":${r.note === null ? "null" : `"${r.note}"`}},`; return at(s + "]"); }],
  ["one log line", N, () => { let t = 0; for (const r of rows) t += at(`[info] user ${r.name} (${r.id}) paid ${r.price}`); return t; }],
  ["one path", N, () => { let t = 0; for (const r of rows) t += at("/users/" + r.id + "/" + r.name); return t; }],
  ["map key", N, () => { const m = new Map<string, number>(); for (const r of rows) m.set(`${r.name}:${r.id}`, r.id); return m.size; }],
  ["object key", N, () => { const o: Record<string, number> = {}; for (const r of rows) o["k" + r.id] = r.id; return o["k5"]; }],
  ["compare with a built text", N, () => { let t = 0; for (const r of rows) if ("user-" + r.id === r.name) t++; return t; }],
  ["escape HTML char by char", line.length, () => { let s = ""; for (const c of line) s += c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c; return at(s); }],
  ["reverse char by char", line.length, () => { let s = ""; for (let i = line.length - 1; i >= 0; i--) s += line[i]; return at(s); }],
  ["pad with +", N, () => { let t = 0; for (let i = 0; i < N; i++) { let s = "" + numbers[i]; while (s.length < 6) s = "0" + s; t += at(s); } return t; }],
]);
