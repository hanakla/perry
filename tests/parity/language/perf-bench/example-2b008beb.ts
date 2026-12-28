// perry-test: run-timeout=100
// The example of the description: a sum over a Map of 1,000 entries, in ns per entry.
const cart = new Map<number, number>();
for (let i = 0; i < 1000; i++) cart.set(i + 1, i % 5);

function totalOf(cart: Map<number, number>): number {
  let total = 0;
  cart.forEach((quantity, price) => {
    total += price * quantity;
  });
  return total;
}

let sink = 0, best = 1e9;
for (let r = 0; r < 40; r++) {
  const start = performance.now();
  for (let i = 0; i < 100; i++) sink += totalOf(cart);
  best = Math.min(best, ((performance.now() - start) * 1e6) / (100 * 1000));
}
console.log("example", best.toFixed(2));
if (sink === 0.5) console.log(sink);
