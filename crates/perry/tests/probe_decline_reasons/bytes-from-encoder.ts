const pick = (x: any): any => x;
const b = pick(new TextEncoder().encode("ab"));
console.log(b.map((v: number) => v + 1).join());
