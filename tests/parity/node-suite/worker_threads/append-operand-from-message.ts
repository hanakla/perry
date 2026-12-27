// The operand of an append is a field of a message: the worker sends a string
// in the first one and objects in the next.
import { isMainThread, parentPort, Worker } from "node:worker_threads";

const last = { get v(): string { return "."; } };
function build(message: { v: string }, rounds: number): string {
  let s = "";
  for (let i = 0; i < rounds; i++) s = s + message.v + last.v;
  return s;
}
if (isMainThread) {
  const w = new Worker(new URL(import.meta.url));
  let left = 3;
  w.on("message", (message: { v: string }) => {
    console.log(build(message, 2));
    if (--left === 0) w.terminate();
  });
} else {
  const values: any[] = ["text", ["x", ["y"]], { z: 1 }];
  for (const v of values) parentPort!.postMessage({ v });
}
