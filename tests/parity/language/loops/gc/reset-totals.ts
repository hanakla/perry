// Shops keep the totals of a day. At the end of it a report takes the largest
// order of every shop, and the totals go back to 0.
class Order {
  id: number;
  amount: number;
  constructor(id: number) { this.id = id; this.amount = id * 3 + 1; }
}
class Shop { orders = 0; sales = 0; largest: any = null; }
class ReportRow { largest: Order | null = null; }
class Region { next: Region | null = null; shops: Shop[][] | null = null; }

const REGIONS = 1600000;
const GROUPS = 80;
const DAYS = 6;
const report: ReportRow[] = [];
function buildRegions(): Region {
  const last = new Region();
  last.shops = [];
  for (let g = 0; g < GROUPS; g++) {
    const group: Shop[] = [];
    for (let i = 0; i < 100; i++) { group.push(new Shop()); report.push(new ReportRow()); }
    last.shops.push(group);
  }
  let first = last;
  for (let i = 0; i < REGIONS; i++) { const region = new Region(); region.next = first; first = region; }
  return first;
}
const regions = buildRegions();
function shopGroups(): Shop[][] {
  let region = regions;
  while (region.next !== null) region = region.next;
  return region.shops!;
}

let bytes = 0;
function readImages(): void {
  for (let i = 0; i < 2000; i++) { const image = new Uint8Array(20000); image[i] = 1; bytes += image[i]; }
}
let recent: Order[] = [];
function makeOrders(): void {
  recent = [];
  for (let i = 0; i < 1600000; i++) { const order = new Order(-1 - i); if (i % 8 === 0) recent.push(order); }
}

function copyLargest(shop: Shop, row: ReportRow): void { row.largest = shop.largest; }
function resetTotals(shops: Record<string, any>[]): void {
  const columns = ["orders", "sales", "largest"];
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < 100; i++) {
      const shop = shops[i];
      shop[columns[c]] = 0;
    }
  }
}
function closeDay(g: number): void {
  const shops = shopGroups()[g];
  for (let i = 0; i < 100; i++) copyLargest(shops[i], report[g * 100 + i]);
  resetTotals(shops as any);
}

let lost = 0;
let reported = 0;
async function main(): Promise<void> {
  for (let trial = 0; trial < 4; trial++) {
    const groups = shopGroups();
    for (let g = 0; g < GROUPS; g++) {
      for (let i = 0; i < 100; i++) {
        report[g * 100 + i].largest = null;
        groups[g][i].largest = new Order(g * 100 + i);
      }
    }
    makeOrders();
    for (let g = 0; g < DAYS * 12; g++) {
      if (g % 12 === 0) readImages();
      await new Promise((done) => setTimeout(done, 5));
      closeDay(g);
    }
    makeOrders();
    for (let i = 0; i < report.length; i++) {
      const order = report[i].largest;
      if (order === null) continue;
      reported++;
      if (order.id !== i || order.amount !== i * 3 + 1) lost++;
    }
  }
  console.log("reported", reported, "lost", lost, recent.length, bytes);
}
main();
export {};
