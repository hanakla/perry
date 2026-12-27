import { setTimeout as wait } from "node:timers/promises";
const pick = (x: any): any => x;
pick(wait(1)).then(() => console.log("done"));
