// Concatenations that together fill many allocation blocks. The text is written
// into the free end of the current block, so this watches the calls that find
// the block full and the results that a collection moves afterwards.

const kept: string[] = [];
let total = 0;
for (let i = 0; i < 300000; i++) {
  const row = `row-${i}-${i * 3}`;
  total += row.length;
  if (i % 30000 === 0) kept.push(row);
}
console.log(total, kept.join(" "));
