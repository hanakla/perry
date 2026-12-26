// The elements of a literal source are locals. They stay live while the
// targets and defaults before their own write allocate.
class Box {
  seen: string[] = [];
  set value(value: any) {
    const garbage: any[] = [];
    for (let i = 0; i < 20; i++) garbage.push({ i, text: `g${i}` });
    this.seen.push(`${value.name}${garbage.length}`);
  }
}
const make = (name: string): any => ({ name: `${name}-${name.length}` });
const box = new Box();
let last: any;
for (let i = 0; i < 2000; i++) {
  [box.value, box.value, last = make(`d${i}`)] = [make(`a${i}`), make(`b${i}`), i % 2 ? make(`c${i}`) : undefined];
  if (box.seen.length > 4) box.seen.splice(0, 2);
}
console.log(box.seen.join(), last.name);
let x: any = make("x");
let y: any = make("y");
for (let i = 0; i < 20001; i++) {
  [x, y] = [y, i % 100 ? x : { name: `${x.name}` }];
}
console.log(x.name, y.name);
