// perry-test: run-timeout=100
// Nanoseconds for one call of an async function that returns past an await, and for one plain element read.
const prices: number[] = [];
for (let i = 0; i < 1024; i++) prices.push(i + 0.5);
async function element(a: number[], i: number): Promise<number> { await null; return a[i]; }
async function sum(a: number[], i: number): Promise<number> { await null; return a[i] * 2 + 1; }
async function awaited(a: number[], i: number): Promise<number> { const v = await a[i]; return v + 1; }
function total(a: number[]): number { let t = 0; for (let i = 0; i < a.length; i++) t += a[i]; return t; }
function pick(a: number[], i: number): number { return a[(i * 7) & 1023]; }

async function time(name: string, count: number, run: (n: number) => Promise<number> | number): Promise<void> {
  await run(count >> 3);
  let best = Infinity;
  for (let r = 0; r < 5; r++) {
    const start = performance.now();
    await run(count);
    best = Math.min(best, performance.now() - start);
  }
  console.log(name, ((best * 1e6) / count).toFixed(3));
}

async function main(): Promise<void> {
  let sink = 0;
  await time("async-element", 200000, async (n) => { for (let i = 0; i < n; i++) sink += await element(prices, i & 1023); return sink; });
  await time("async-arithmetic", 200000, async (n) => { for (let i = 0; i < n; i++) sink += await sum(prices, i & 1023); return sink; });
  await time("await-element", 200000, async (n) => { for (let i = 0; i < n; i++) sink += await awaited(prices, i & 1023); return sink; });
  await time("plain-loop", 20480000, (n) => { for (let i = 0; i < n; i += 1024) sink += total(prices); return sink; });
  await time("plain-read", 20000000, (n) => { for (let i = 0; i < n; i++) sink += pick(prices, i); return sink; });
  if (Number.isNaN(sink)) console.log("broken 0");
}
main();
