// perry-test: run-timeout=100
// As paths.ts, for the callbacks of map-foreach-sloppy-callback.cts.
const probe: any = new Map([[0, 0]]);
const mark = (n: number): void => { try { probe.forEach(n); } catch {} };
let sink = 0;
function sloppy(this: any): void { sink += typeof this === "object" ? 1 : 0; }
function strict(this: any): void { "use strict"; sink += typeof this === "object" ? 1 : 0; }
mark(999);
[new Map([[1, 2]]), new Set([1])].forEach((walked: any, kind) => {
  [7, "text", true, undefined, null].forEach((receiver, i) => {
    walked.forEach(sloppy, receiver);
    mark(300 + 100 * kind + i);
    walked.forEach(strict, receiver);
    mark(310 + 100 * kind + i);
  });
});
console.log("sink", sink);
