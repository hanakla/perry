// perry-test: run-timeout=100
const J = (s: string): any => JSON.parse(s); let q: any = 0; const W = 9;
function u8(o: any) { let t = 0; for (let i = 0; i < o.length; i++) t += o[i]; return t; }
function str(o: any) { let t = 0; for (let i = 0; i < o.length; i++) if (o[i] === "a") t++; return t; }
function rec(o: any, ks: any) { let t = 0; for (let i = 0; i < 1000; i++) { const k = ks[i & 7]; t += o[k]; } return t; }
function num(o: any) { let t = 0; for (let i = 0; i < 1000; i++) t += o[i & 7]; return t; }
function idk(o: any) { let t = 0; for (let i = 0; i < 1000; i++) t += o[i]; return t; }
function cat(o: any) { let t = 0; for (let i = 0; i < o.length; i++) { const p = o[i]; t += (p[0] + p[1] + p[2]).length; } return t; }
function arr(o: any) { let t = 0; for (let i = 0; i < o.length; i++) t += o[i]; return t; }
function call(o: any, f: any) { let t = 0; for (let i = 0; i < o.length; i++) t += f(o[i]); return t; }
const idobj: any = {}; for (let i = 0; i < 1000; i++) idobj[i] = i; const ks = J('["a","b","c","d","e","f","g","h"]'); const r = J('{"a":1,"b":2,"c":3,"d":4,"e":5,"f":6,"g":7,"h":8}');
const strs = J(JSON.stringify(Array.from({ length: 1000 }, (_, i) => ["a" + i, "b", "c"]))); const nums = J(JSON.stringify(Array.from({ length: 1000 }, (_, i) => i))); const fs: any[] = [(v: any) => v + 1, (v: any) => v + 2];
const U = new Uint8Array(1000).fill(3), F = new Float64Array(1000).fill(1.5), S = "abcdefghij".repeat(100);
function b(n: string, f: () => any, c = 3000) { let m = 1e9; for (let w = 0; w < W; w++) { const t = performance.now(); for (let i = 0; i < c; i++) q += f(); m = Math.min(m, (performance.now() - t) * 1e3 / c); } console.log(n.padEnd(22), m.toFixed(2)); }
b("Uint8Array", () => u8(U)); b("Float64Array", () => u8(F)); b("string", () => str(S)); b("record by name", () => rec(r, ks)); b("object by index", () => idk(idobj)); b("array i&7", () => num(nums)); b("tuples of strings", () => cat(strs), 500); b("array", () => arr(nums)); b("array + call", () => call(nums, fs[q > 0 ? 0 : 1]));
