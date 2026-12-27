// One call per kind of receiver, each after a line that names it on stderr.
import { EventEmitter } from "node:events";
import { Readable, PassThrough } from "node:stream";
import * as http from "node:http";
const pick = (x: any): any => x;
const f = () => 1;
class SubMap extends Map<any, any> { twice() { return 2; } }
class SubSet extends Set<any> {}
class SubArray extends Array<any> {}
class SubPromise extends Promise<any> {}
class Emitter extends EventEmitter {}
class Point { x = 1; }
let sink: any;
function at(name: string, run: () => any): void { console.error("AT " + name); try { sink = run(); } catch (e: any) { console.error("THREW " + e.message); } }
const subMap = pick(new SubMap([[1, 1]])), subSet = pick(new SubSet([1])), subArray = pick(SubArray.from([1, 2]));
const out = pick(process.stdout), emitter = pick(new EventEmitter()), subEmitter = pick(new Emitter());
const readable = pick(Readable.from(["a"])), pass = pick(new PassThrough()), server = pick(http.createServer());
const noted = pick(new Map()); noted.note = 1;
const map = pick(new Map([[1, 1]])), it = map.keys();
for (let round = 0; round < 2; round++) {
  at("subMap.forEach", () => subMap.forEach(f));
  at("subMap.get", () => subMap.get(1));
  at("subMap.keys", () => subMap.keys());
  at("subMap.twice", () => subMap.twice());
  at("subSet.forEach", () => subSet.forEach(f));
  at("subArray.forEach", () => subArray.forEach(f));
  at("subArray.concat3", () => subArray.concat(1, 2, 3));
  at("subPromise.then", () => pick(SubPromise.resolve(1)).then(f));
  at("map.forEach", () => map.forEach(f));
  at("noted.forEach", () => noted.forEach(f));
  at("iterator.next", () => it.next());
  at("stdout.write", () => out.write("x\n"));
  at("stdout.cork", () => out.cork());
  at("stdout.uncork", () => out.uncork());
  at("stdout.on", () => out.on("finish", f));
  at("emitter.on", () => emitter.on("x", f));
  at("emitter.emit", () => emitter.emit("x"));
  at("subEmitter.on", () => subEmitter.on("x", f));
  at("readable.on", () => readable.on("end", f));
  at("pass.write", () => pass.write("x"));
  at("server.on", () => server.on("close", f));
  at("params.get", () => pick(new URLSearchParams("a=1")).get("a"));
  at("headers.get", () => pick(new Headers({ a: "1" })).get("a"));
  at("abort.abort", () => pick(new AbortController()).abort());
  at("object.toString", () => pick({ a: 1 }).toString());
  at("object.valueOf", () => pick({ a: 1 }).valueOf());
  at("object.toLocaleString", () => pick({ a: 1 }).toLocaleString());
  at("instance.toString", () => pick(new Point()).toString());
  at("array.toString", () => pick([1]).toString());
  at("array.forEach2", () => pick([1]).forEach(f, null));
  at("promise.then", () => pick(Promise.resolve(1)).then(f));
  at("date.getDay", () => pick(new Date(5)).getDay());
  at("regexp.exec", () => pick(/a/).exec("a"));
  at("error.toString", () => pick(new Error("e")).toString());
  at("float64.map", () => pick(new Float64Array(2)).map(f));
  at("buffer.slice", () => pick(Buffer.from("ab")).slice(1));
  at("weakMap.get", () => pick(new WeakMap()).get({}));
  at("string.padEnd3", () => pick("a").padEnd(3, "b", 1));
}
console.error("AT end");
if (sink === "x") console.log("sink");
process.exit(0);
