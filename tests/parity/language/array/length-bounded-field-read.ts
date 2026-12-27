// A field `K[]` of a generic class, read in a loop its length bounds. Each class
// changes the array in one way, so that one way does not decide how the others compile.
class Plain<K> {
  private keys: K[] = [];
  add(key: K): void { this.keys.push(key); }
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
}

class Widened<K> {
  private keys: K[] = [];
  add(key: K): void { this.keys.push(key); }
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
  widen(length: number): void { this.keys.length = length; }
}

class Punched<K> {
  private keys: K[] = [];
  add(key: K): void { this.keys.push(key); }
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
  punch(index: number): void { delete this.keys[index]; }
}

class Watched<K> {
  private keys: K[] = [];
  add(key: K): void { this.keys.push(key); }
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
  countReadsAt(index: number, value: K): () => number {
    let reads = 0;
    Object.defineProperty(this.keys, index, { get() { reads++; return value; }, configurable: true });
    return () => reads;
  }
}

class Shrinking<K> {
  private keys: K[] = [];
  add(key: K): void { this.keys.push(key); }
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
  shrinkAt(index: number, value: K): void {
    const keys = this.keys;
    Object.defineProperty(keys, index, { get() { keys.length = index + 1; return value; }, configurable: true });
  }
}

class Adopting<K> {
  private keys: K[] = [];
  add(key: K): void { this.keys.push(key); }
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
  adopt(keys: K[]): void { this.keys = keys; }
}

// Plain keys.
const plain = new Plain<string>();
for (const k of ["a", "b", "c", "b"]) plain.add(k);
console.log(plain.indexOf("c"), plain.indexOf("z"), plain.count("b"));

// The array grows and moves between the reads.
const grown = new Plain<any>();
grown.add("first");
console.log(grown.indexOf("first"));
for (let i = 0; i < 50000; i++) grown.add({ i });
grown.add("tail");
const junk: any[] = [];
for (let i = 0; i < 100000; i++) junk.push({ i });
console.log(grown.indexOf("tail"), grown.indexOf("first"), grown.count("tail"), junk.length);

// A length past the stored elements.
const wide = new Widened<any>();
wide.add("first");
wide.widen(2000);
console.log(wide.indexOf("first"), wide.count(undefined), wide.indexOf("none"));

// Holes between elements.
const holey = new Punched<any>();
for (const k of ["x", "gone", "y", "gone", "x"]) holey.add(k);
holey.punch(1);
holey.punch(3);
console.log(holey.count("x"), holey.count(undefined), holey.indexOf("gone"), holey.indexOf("y"));

// A getter on an index runs at every read.
const watched = new Watched<any>();
for (const k of ["a", "b", "c"]) watched.add(k);
const reads = watched.countReadsAt(1, "g");
console.log(watched.indexOf("g"), watched.indexOf("c"), watched.count("g"), reads());

// The array shrinks inside the loop's own getter.
const shrinking = new Shrinking<any>();
for (const k of ["a", "b", "c", "d"]) shrinking.add(k);
shrinking.shrinkAt(1, "b");
console.log(shrinking.indexOf("d"), shrinking.count("b"), shrinking.indexOf("a"));

// A Proxy bound to the array type.
const seen: string[] = [];
const proxied = new Adopting<string>();
proxied.adopt(new Proxy(["p", "q", "p"], {
  get(t, k, r) { if (typeof k === "string") seen.push(k); return Reflect.get(t, k, r); },
}) as string[]);
console.log(proxied.count("p"), proxied.indexOf("q"));
console.log(seen.join(","));

// A subclass of Array.
class Sub extends Array<any> { extra = "x"; }
const sub = new Sub();
sub.push("s", "t", "s");
const subbed = new Adopting<any>();
subbed.adopt(sub);
console.log(subbed.count("s"), subbed.indexOf("t"), sub.extra);
