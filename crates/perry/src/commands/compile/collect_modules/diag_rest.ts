const t = (f: () => any): string => { try { return String(f()); } catch (e) { return (e as Error).name[0]; } };
const early = [t(() => gen()), t(() => method()), t(() => field()), t(() => nativeParent()), t(() => local()), t(() => obj()), t(() => loop()), t(() => expr())];
let log = "";
asyncOne().then((v) => { log += v; }, (e) => { log += e.name[0]; });
class Base { x = 5; }
const Holder = { Base };
function gen() { return [...(function* () { class D extends Base {} yield new D().x; })()][0]; }
function method() { return new (class { run() { class D extends Base {} return new D().x; } })().run(); }
function field() { return new (class { v = new (class extends Base {})().x; })().v; }
function nativeParent() { class E extends Error {} return new E("m").message; }
function local() { class L { x = 1; } class D extends L {} return new D().x; }
function obj() { class D extends Holder.Base {} return new D().x; }
function loop() { let s = 0; for (let i = 0; i < 3; i++) { class D extends Base {} s += new D().x; } return s; }
function expr() { return new (class extends (Base as any) {})().x; }
async function asyncOne() { class D extends Base {} return new D().x; }
const late = [t(() => gen()), t(() => method()), t(() => field()), t(() => nativeParent()), t(() => local()), t(() => obj()), t(() => loop()), t(() => expr())];
let cyc = "";
cyc += t(() => { class A extends B {} class B extends A {} return 1; });
setTimeout(() => console.log(early.join(""), late.join(""), cyc, log), 1);
