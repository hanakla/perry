// perry-test: run-timeout=100
// The programs of the crash: a Map or a Set read as an ordinary object.
const sources: any[] = [new Map([["a", 1]]), new Set([1, 2, 3]), new Date(0), /x/g, Promise.resolve(1), new WeakMap(), new Error("e")];
let total = 0;
for (let r = 0; r < 3000; r++) for (const s of sources) {
  total += Object.keys(Object.assign({}, s)).length + Object.keys({ ...s }).length + Object.keys({ ...s, k: 1 }).length + Object.keys({ k: 1, ...s }).length;
}
console.log(total, JSON.stringify(Object.assign([], new Map([["a", 1]]))), JSON.stringify(Object.assign({ p: 1 }, new Set([1]), { q: 2 }, new Map())));
