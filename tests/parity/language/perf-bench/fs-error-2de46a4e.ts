// perry-test: run-timeout=100
// The programs of the change that gave an Error its own loop in the copy.
import fs from "node:fs";
let e: any; try { fs.statSync("/nope"); } catch (x) { e = x; }
const m = e.message;
const n: any = new Error(m);
console.log(n.code, n.syscall, n.errno, n.path);
console.log(Object.keys(e).join(), Object.hasOwn(e, "code"), JSON.stringify(Object.getOwnPropertyDescriptor(e, "code")));
console.log(JSON.stringify(e), JSON.stringify({ ...e }), JSON.stringify(Object.assign({}, e)), JSON.stringify({ head: 1, ...e }));
const user: any = new Error("u"); user.foo = 1; user.message = "changed"; user.a = 1; user.b = 2; user.a = 3;
console.log(JSON.stringify(user), JSON.stringify({ ...user }), Object.keys(user).join(), "message" in { ...user }, "stack" in { ...user });
