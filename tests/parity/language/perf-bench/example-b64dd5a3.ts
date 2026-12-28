// perry-test: run-timeout=100
// A decimal library's value in a field that is typed `number`.
const audit: string[] = [];
const total = { toString: () => (audit.push("format"), "12.50") } as unknown as number;
const currency = (): string => (audit.push("currency"), "EUR");
const label = (amount: number): string => "total: " + String(amount) + " " + currency() + " net";

console.log(label(total), "|", audit.join(", "));
const id = Symbol("order-7") as unknown as number;
try {
  console.log(label(id));
} catch (error) {
  console.log((error as Error).name);
}
