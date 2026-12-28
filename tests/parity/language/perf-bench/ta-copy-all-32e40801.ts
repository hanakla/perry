// perry-test: run-timeout=100
let sink = 0;
function time(name: string, n: number, f: () => any) {
  for (let i = 0; i < n; i++) { const r = f(); if (r) sink++; }
  let best = Infinity;
  for (let rep = 0; rep < 5; rep++) {
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < n; i++) { const r = f(); if (r) sink++; }
    const ns = Number(process.hrtime.bigint() - t0) / n;
    if (ns < best) best = ns;
  }
  console.log(`${name}  ${best.toFixed(1)} ns`);
}

const N = 4000;
const u8 = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
const f8 = new Float64Array([1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5]);
const i32 = new Int32Array([1, 2, 3, 4, 5, 6, 7, 8]);
const buf = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8]);
const ab = new ArrayBuffer(8);
const dv = new DataView(ab);
const named: any = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
named.label = "x";
const arr = [1, 2, 3, 4, 5, 6, 7, 8];
const str = "abcdefgh";
const args = (function (..._r: number[]) { return arguments; })(1, 2, 3, 4, 5, 6, 7, 8);
const indexed: any = { 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 8 };

for (const n of [0, 1, 8, 64, 1000]) {
  const rounds = n === 1000 ? N / 80 : n === 64 ? N / 8 : N;
  const bytes = new Uint8Array(n).fill(3);
  const floats = new Float64Array(n).fill(1.5);
  time(`{...Float64Array} ${n} elements`, rounds, () => ({ ...floats }));
  time(`{z: 1, ...Float64Array} ${n} elements`, rounds, () => ({ z: 1, ...floats }));
  time(`assign({}, Float64Array) ${n} elements`, rounds, () => Object.assign({}, floats));
  time(`{...Uint8Array} ${n} elements`, rounds, () => ({ ...bytes }));
  time(`assign({}, Uint8Array) ${n} elements`, rounds, () => Object.assign({}, bytes));
}
time("spread Int32Array 8", N, () => ({ ...i32 }));
time("spread Buffer 8", N, () => ({ ...buf }));
time("spread ArrayBuffer", N, () => ({ ...ab }));
time("spread DataView", N, () => ({ ...dv }));
time("spread Uint8Array 8 with a named key", N, () => ({ ...named }));
time("spread a: 1 then Uint8Array 8", N, () => ({ a: 1, ...u8 }));
time("spread Array 8", N, () => ({ ...arr }));
time("spread string 8", N, () => ({ ...(str as any) }));
time("spread arguments 8", N, () => ({ ...(args as any) }));
time("spread object of 8 index keys", N, () => ({ ...indexed }));
time("assign Buffer 8", N, () => Object.assign({}, buf));
time("assign ArrayBuffer", N, () => Object.assign({}, ab));
time("assign DataView", N, () => Object.assign({}, dv));
time("assign Array 8", N, () => Object.assign({}, arr));
time("assign string 8", N, () => Object.assign({}, str));

const holey: any[] = [];
for (let i = 0; i < 64; i += 8) holey[i] = i;
const arr64 = new Array(64).fill(1);
const none: any[] = [];
const day = new Date(0);
const parent = { a: 1 };
time("spread two Uint8Array 8", N, () => ({ ...u8, ...u8 }));
time("spread array with holes 64", N, () => ({ ...holey }));
time("spread Array 64", N / 8, () => ({ ...arr64 }));
time("assign(Object.create(p), Uint8Array 8)", N, () => Object.assign(Object.create(parent), u8));
time("assign(Object.create(null), Uint8Array 8)", N, () => Object.assign(Object.create(null), u8));
time("spread Array 0", N, () => ({ ...none }));
time("spread string 1", N, () => ({ ...("a" as any) }));
time("rest of Uint8Array 8", N, () => { const { 0: _first, ...rest } = u8 as any; return rest; });
const absent: any = undefined;
time("spread undefined", N, () => ({ ...absent }));
time("{z: 1, ...undefined}", N, () => ({ z: 1, ...absent }));
time("{z: 1}", N, () => ({ z: 1 }));
time("spread Date", N, () => ({ ...(day as any) }));
const options: [number, any][] = [0, 1, 4, 16].map((n) => {
  const o: any = {};
  for (let i = 0; i < n; i++) o["k" + i] = i;
  return [n, o];
});
for (const [n, o] of options) time(`{a: 1, b: 2, ...${n} keys}`, N, () => ({ a: 1, b: 2, ...o }));
const four = options[2][1];
time("{a: 1, ...4 keys, b: 2, c: 3}", N, () => ({ a: 1, ...four, b: 2, c: 3 }));
time("{...4 keys, a: 1}", N, () => ({ ...four, a: 1 }));
class Four { k0 = 0; k1 = 1; k2 = 2; k3 = 3; }
const instance = new Four();
time("{a: 1, ...class instance, b: 2, c: 3}", N, () => ({ a: 1, ...instance, b: 2, c: 3 }));
const lit4 = { k0: 0, k1: 1, k2: 2, k3: 3 };
const lit16 = { k0: 0, k1: 1, k2: 2, k3: 3, k4: 4, k5: 5, k6: 6, k7: 7, k8: 8, k9: 9, k10: 10, k11: 11, k12: 12, k13: 13, k14: 14, k15: 15 };
time("{a: 1, b: 2, ...literal of 4 keys}", N, () => ({ a: 1, b: 2, ...lit4 }));
time("{a: 1, b: 2, ...literal of 16 keys}", N, () => ({ a: 1, b: 2, ...lit16 }));
time("{a: 1, ...literal of 4 keys, b: 2, c: 3}", N, () => ({ a: 1, ...lit4, b: 2, c: 3 }));
time("{...literal of 4 keys, a: 1}", N, () => ({ ...lit4, a: 1 }));
for (const n of [12, 14, 18, 20]) {
  const o: any = {};
  for (let i = 0; i < n; i++) o["k" + i] = i;
  time(`{a: 1, b: 2, ...${n} keys}`, N, () => ({ a: 1, b: 2, ...o }));
  time(`{c: 1, d: 2, ...${n} keys}`, N, () => ({ c: 1, d: 2, ...o }));
}
if (sink === 0) console.log("sink");
