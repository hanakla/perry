// A field `K[]` of a generic class, read in a loop its length bounds.
class Holder<K> {
  private keys: K[];
  constructor(keys: K[]) { this.keys = keys; }
  indexOf(key: K): number {
    for (let i = 0; i < this.keys.length; i++) {
      if (this.keys[i] === key) return i;
    }
    return -1;
  }
  count(key: K): number {
    let n = 0;
    for (let i = 0; i < this.keys.length; i++) {
      if (this.keys[i] === key) n++;
    }
    return n;
  }
  kinds(): string {
    let s = "";
    for (let i = 0; i < this.keys.length; i++) s += typeof this.keys[i] + " ";
    return s;
  }
}

// Plain keys.
const plain = new Holder<string>(["a", "b", "c", "b"]);
console.log(plain.indexOf("c"), plain.indexOf("z"), plain.count("b"));

// A length past the stored elements.
const wide: any[] = new Array(2000);
wide[1999] = "last";
const wideHolder = new Holder<any>(wide);
console.log(wideHolder.indexOf("last"), wideHolder.count(undefined), wideHolder.indexOf("none"));

// Holes between elements.
const holey: any[] = ["x", , "y", , "x"];
const holeyHolder = new Holder<any>(holey);
console.log(holeyHolder.count("x"), holeyHolder.count(undefined), holeyHolder.kinds());

// A getter on an index runs at every read.
const withGetter: any[] = ["a", "b", "c"];
let reads = 0;
Object.defineProperty(withGetter, 1, { get() { reads++; return "g" + reads; }, configurable: true });
const getterHolder = new Holder<any>(withGetter);
console.log(getterHolder.indexOf("g1"), getterHolder.indexOf("g1"), getterHolder.count("c"), reads);

// The array grows and moves after the holder took it.
const grown: any[] = ["first"];
const grownHolder = new Holder<any>(grown);
for (let i = 0; i < 50000; i++) grown.push({ i });
grown.push("tail");
const junk: any[] = [];
for (let i = 0; i < 100000; i++) junk.push({ i });
console.log(grownHolder.indexOf("tail"), grownHolder.indexOf("first"), grownHolder.count("tail"), junk.length);

// A Proxy bound to the array type.
const seen: string[] = [];
const proxy = new Proxy(["p", "q", "p"], {
  get(t, k, r) { if (typeof k === "string") seen.push(k); return Reflect.get(t, k, r); },
});
const proxyHolder = new Holder<string>(proxy as string[]);
console.log(proxyHolder.count("p"), proxyHolder.indexOf("q"));
console.log(seen.join(","));

// A subclass of Array.
class Sub extends Array<any> { extra = "x"; }
const sub = new Sub();
sub.push("s", "t", "s");
const subHolder = new Holder<any>(sub);
console.log(subHolder.count("s"), subHolder.indexOf("t"), subHolder.kinds(), sub.extra);

// The array shrinks inside the loop's own getter.
const shrinking: any[] = ["a", "b", "c", "d"];
Object.defineProperty(shrinking, 1, { get() { shrinking.length = 2; return "b"; }, configurable: true });
const shrinkingHolder = new Holder<any>(shrinking);
console.log(shrinkingHolder.indexOf("d"), shrinking.length);
