// perry-test: run-timeout=100
const price = { valueOf: () => 1200, toString: () => "¥1,200" };

function rows(n: number): string {
  let line = "";
  for (let i = 0; i < n; i++) {
    line = line + price + ",";
  }
  return line;
}

function twoOperands(n: number): string {
  let line = "";
  const end = ",";
  for (let i = 0; i < n; i++) {
    line = line + price + end;
  }
  return line;
}

console.log("literal " + rows(2) + " end");
console.log("local " + twoOperands(2) + " end");
