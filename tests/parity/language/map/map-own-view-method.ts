// A loop over m.values(), m.keys() or m.entries() calls the method the Map owns.
// Every loop has one source, a Map the compiler can follow from its constructor
// to the loop, so it may drop the question whether the entries can be read by
// index. map-for-of-receivers.ts gives one loop many values and keeps it.
const values: Map<string, number> = new Map([["a", 1]]);
(values as any).values = () => ["own values"];
for (const v of values.values()) console.log(v);

const keys: Map<string, number> = new Map([["a", 1]]);
Object.defineProperty(keys, "keys", { value: () => ["own keys"] });
for (const k of keys.keys()) console.log(k);

const entries: Map<string, number> = new Map([["a", 1]]);
Object.defineProperty(entries, "entries", { get: () => () => [["own", "entries"]] });
for (const [k, v] of entries.entries()) console.log(k, v);
for (const [k, v] of entries) console.log(k, v);

const elements: Set<number> = new Set([1]);
(elements as any).values = () => ["own set values"];
for (const e of elements.values()) console.log(e);

const computed: Map<string, number> = new Map([["a", 1]]);
(computed as any)[["val", "ues"].join("")] = () => ["own computed key"];
for (const v of computed.values()) console.log(v);
