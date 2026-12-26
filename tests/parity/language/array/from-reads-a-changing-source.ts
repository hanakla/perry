// The function of `Array.from` runs between two reads of the source. What it
// does to the source shows in the elements that follow.
const show = (label: string, ...values: unknown[]): void => console.log(label, ...values);

const set = new Set<any>([1, 2, 3]);
show("set", Array.from(set, (x: any) => { if (x < 9) set.add(x + 2); set.delete(x + 1); return x; }).join());
const cleared = new Set<any>([1, 2, 3]);
show("cleared set", Array.from(cleared, (x: any) => { cleared.clear(); return x; }).join());
const map = new Map<any, any>([[1, "a"], [2, "b"]]);
show("map", Array.from(map as any, ([k, v]: any) => { if (k < 4) map.set(k + 1, v + v); return k + v; }).join());
const list: any[] = [1, 2, 3];
show("array", Array.from(list, (x: any) => { if (list.length < 6) list.push(x * 10); return x; }).join());
const bytes = new Uint8Array([1, 2, 3]);
show("byte array", Array.from(bytes, (x: any, i: number) => { bytes[2] = 9; return x + i; }).join());
const floats = new Float64Array([1.5, 2.5, 3.5]);
show("typed array", Array.from(floats, (x: any) => { floats.fill(0); return x; }).join());
const buffer = Buffer.from("abc");
show("buffer", Array.from(buffer, (x: any) => { buffer.fill("z"); return x; }).join());
function args(..._: any[]): string {
  const own = arguments as any;
  return Array.from(own, (x: any) => { own[1] = "changed"; own.length = 2; return x; }).join();
}
show("arguments", args(1, 2, 3));
let text = "añ😀";
show("string", Array.from(text, (c) => { text += c; return c + c; }).join());
const own: any = { limit: 2, *[Symbol.iterator]() { for (let i = 0; i < own.limit; i++) yield i; } };
show("iterator", Array.from(own, (x: any) => { if (own.limit < 5) own.limit++; return x; }).join());

// The first throw closes the iterator and leaves the rest unread.
const seen: any[] = [];
try {
  Array.from(new Set([1, 2, 3]), (x) => { seen.push(x); if (x === 2) throw new Error("stop"); return x; });
} catch (error) {
  show("throws", (error as Error).message, ...seen);
}
// A result of another class: its setters are user code too.
class Watched {
  length = 0;
  constructor() {
    return new Proxy(this, {
      defineProperty(target, key, descriptor) {
        if (key === "0") watched.add("late");
        return Reflect.defineProperty(target, key, descriptor);
      },
    });
  }
}
const watched = new Set<any>(["first"]);
const result: any = (Array.from as any).call(Watched, watched);
show("other result", result.length, result[0], result[1]);
show("this and index", ...Array.from(new Set(["a", "b"]), function (this: any, x, i) { return this.name + x + i; }, { name: "n" }));
