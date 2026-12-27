// `for r, for j: o = boxes[j]; o[K[(r + j) % 2]] = number` reads its key from K
// before each store. An element of K can be a getter, its own or one that a hole
// inherits, and then every store calls it once, between the stores around it. The
// conversion of an element that is an object to a key runs once for each store too.
const COUNT = 10;
const ROUNDS = 12;

function write(boxes: any, K: any): void {
  for (let r = 0; r < ROUNDS; r++) {
    for (let j = 0; j < COUNT; j++) {
      const o = boxes[j];
      o[K[(r + j) % 2]] = r * 100 + j;
    }
  }
}

let boxes: any[] = [];
let calls = 0;
let seen = '';
// What the getter sees shows which stores ran before it.
function note(name: string): string {
  let total = 0;
  for (const box of boxes) total += box.a + box.v;
  calls++;
  seen += ' ' + name + total;
  return name;
}
function run(title: string, K: any): void {
  boxes = Array.from({ length: COUNT }, () => ({ a: 0, v: 0 }));
  calls = 0;
  seen = '';
  write(boxes, K);
  console.log(title, calls + seen);
  console.log(JSON.stringify(boxes));
}

run('strings', ['a', 'v']);
run('frozen', Object.freeze(['a', 'v']));

const own: any = ['a', 'v'];
Object.defineProperty(own, '1', { get: () => note('v') });
run('own getter', own);

const both: any = ['a', 'v'];
Object.defineProperty(both, '0', { get: () => note('a') });
Object.defineProperty(both, '1', { get: () => note('v') });
run('two getters', both);

const changing: any = ['a', 'v'];
Object.defineProperty(changing, '1', { get: () => note(calls % 3 === 0 ? 'a' : 'v') });
run('another key each time', changing);

const child: any = ['a', , 'v'];
Object.setPrototypeOf(child, Object.create(Array.prototype, { 1: { get: () => note('v') } }));
run('getter of its prototype', child);

run('toString', ['a', { toString: () => note('v') }]);
run('Symbol.toPrimitive', ['a', { [Symbol.toPrimitive]: () => note('v') }]);
const symbol = Symbol('v');
run('symbol', ['a', symbol]);
console.log(boxes.map((box) => box[symbol]).join(' '));
export {};
