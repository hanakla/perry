// perry-test: run-timeout=100
// The time tells the way a copy of 64 elements takes: by number, or by name.
let sink = 0;
const bytes = new Uint8Array(64).fill(3);
const setter = { set 100(_v: number) { sink++; } };
const time = (name: string, f: () => any): void => {
  let best = Infinity;
  for (let r = 0; r < 12; r++) { const t = performance.now(); for (let i = 0; i < 300; i++) if (f()) sink++; best = Math.min(best, (performance.now() - t) * 1e6 / 300); }
  console.log(`${name}  ${best.toFixed(1)} ns`);
};
time("{...bytes}", () => ({ ...bytes }));
time("{__proto__: setter, ...bytes}", () => ({ __proto__: setter, ...bytes } as any));
time("assign(create(null), bytes)", () => Object.assign(Object.create(null), bytes));
time("assign(create(setter), bytes)", () => Object.assign(Object.create(setter), bytes));
if (sink === 0.5) console.log(sink);
