// perry-test: run-timeout=100
// ns per entry of a function that adds up an order: item id to quantity, and a Set of selected ids.
const N = 2000;
const prices: number[] = []; const quantities = new Map<number, number>(); const selected = new Set<number>();
for (let i = 0; i < N; i++) { prices.push(i % 50 + 1); quantities.set(i, i % 5); selected.add(i); }

function orderTotal(quantities: Map<number, number>, prices: number[]): number {
  let total = 0;
  for (const [item, quantity] of quantities) total += prices[item] * quantity;
  return total;
}

function selectedPrice(selected: Set<number>, prices: number[]): number {
  let total = 0;
  for (const item of selected) total += prices[item];
  return total;
}

let sink = 0;
for (const [name, f] of [["orderTotal", () => orderTotal(quantities, prices)], ["selectedPrice", () => selectedPrice(selected, prices)]] as [string, () => number][]) {
  for (let r = 0; r < 200; r++) sink += f();
  let b = 1e9; const end = performance.now() + 1500;
  while (performance.now() < end) { const t = performance.now(); for (let r = 0; r < 20; r++) sink += f(); b = Math.min(b, (performance.now() - t) / 20 * 1e6 / N); }
  console.log(name, b.toFixed(2));
}
if (sink === 0.5) console.log(sink);
