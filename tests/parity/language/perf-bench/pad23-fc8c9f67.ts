// perry-test: run-timeout=100
// The same three forms in every program. Only the number of unrelated functions before them differs,
// so only the addresses of the runtime's functions change.
const N = 2000; let sink = 0;
function pad0(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 31 + i) % 1009; return s; }
sink += pad0(3);
function pad1(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 33 + i) % 1010; return s; }
sink += pad1(4);
function pad2(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 35 + i) % 1011; return s; }
sink += pad2(5);
function pad3(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 37 + i) % 1012; return s; }
sink += pad3(6);
function pad4(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 39 + i) % 1013; return s; }
sink += pad4(7);
function pad5(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 41 + i) % 1014; return s; }
sink += pad5(8);
function pad6(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 43 + i) % 1015; return s; }
sink += pad6(9);
function pad7(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 45 + i) % 1016; return s; }
sink += pad7(10);
function pad8(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 47 + i) % 1017; return s; }
sink += pad8(11);
function pad9(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 49 + i) % 1018; return s; }
sink += pad9(12);
function pad10(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 51 + i) % 1019; return s; }
sink += pad10(13);
function pad11(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 53 + i) % 1020; return s; }
sink += pad11(14);
function pad12(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 55 + i) % 1021; return s; }
sink += pad12(15);
function pad13(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 57 + i) % 1022; return s; }
sink += pad13(16);
function pad14(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 59 + i) % 1023; return s; }
sink += pad14(17);
function pad15(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 61 + i) % 1024; return s; }
sink += pad15(18);
function pad16(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 63 + i) % 1025; return s; }
sink += pad16(19);
function pad17(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 65 + i) % 1026; return s; }
sink += pad17(20);
function pad18(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 67 + i) % 1027; return s; }
sink += pad18(21);
function pad19(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 69 + i) % 1028; return s; }
sink += pad19(22);
function pad20(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 71 + i) % 1029; return s; }
sink += pad20(23);
function pad21(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 73 + i) % 1030; return s; }
sink += pad21(24);
function pad22(x: number): number { let s = x; for (let i = 0; i < x; i++) s = (s * 75 + i) % 1031; return s; }
sink += pad22(25);
const forms: [string, () => number][] = [
  ["{a: 1, ...(c && {b: 2})}, c alternates", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { a: 1, ...(i % 2 === 0 && { b: 2 }) }; t += o.a; } return t; }],
  ["{a: 1, ...(c && {b: 2})}, c is false", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { a: 1, ...(i < 0 && { b: 2 }) }; t += o.a; } return t; }],
  ["{a: 1, ...(c && {b: 2})}, c is true", () => { let t = 0; for (let i = 0; i < N; i++) { const o: any = { a: 1, ...(i >= 0 && { b: 2 }) }; t += o.a; } return t; }],
];
for (const [name, f] of forms) {
  for (let r = 0; r < 200; r++) sink += f();
  let best = 1e9; const end = performance.now() + 350;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 10; r++) sink += f(); best = Math.min(best, (performance.now() - t) / 10 * 1e6 / N); }
  console.log(name.padEnd(44) + best.toFixed(2) + " ns");
}
if (sink === 0.5) console.log(sink);
