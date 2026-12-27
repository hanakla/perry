// A class inside a function reads its superclass each time the function
// evaluates it. Before the superclass is declared, that read throws, and
// nothing after it in the class runs.
let evaluated = 0;
function key(): string { evaluated++; return "k"; }
function p(label: string, f: () => unknown): void {
  evaluated = 0;
  let out: string;
  try { out = "value " + String(f()); } catch (e) { out = String(e); }
  console.log(label, "|", out, "| evaluated", evaluated);
}
function all(when: string): void {
  p(when + " declaration", () => declared());
  p(when + " expression", () => expression());
  p(when + " returned expression", () => new (returned())().x);
  p(when + " computed and static members", () => members());
  p(when + " class that names itself", () => naming());
  p(when + " two levels", () => levels());
  p(when + " captured variable", () => captured(3));
  p(when + " never constructed", () => unused());
  p(when + " closure", () => closure()());
}

all("early");
// A function that runs once evaluates its class once.
try { console.log(onceEarly()); } catch (e) { console.log("once early", String(e)); }
(function () {
  try { console.log(inside()); } catch (e) { console.log("once inside", String(e)); }
  function inside() { class D extends Base { static { evaluated++; } } return new D().x; }
})();

class Base {
  x = 5;
  static made = during();
  static nested() { class D extends Base { y = 1; } return new D().x; }
  static inner = Base.nested();
}
console.log("static element", Base.made, "| own body", Base.inner);
all("late");
console.log("once late", onceLate());

// Classes that extend each other: the first one reads the second too early.
try {
  // @ts-ignore
  class A extends B {}
  // @ts-ignore
  class B extends A {}
} catch (e) { console.log("cycle", String(e)); }

function declared() { class D extends Base {} return new D().x; }
function expression() { const D = class extends Base { y = 1; }; const d = new D(); return d.x + d.y; }
function returned() { return class extends Base {}; }
function members() {
  class D extends Base { static [key()] = key(); static { evaluated++; } }
  return new D().x;
}
function naming() { class D extends Base { copy() { return new D(); } } return new D().copy().x; }
function levels() { class D extends Base {} class E extends D {} return new E().x; }
function captured(n: number) { class D extends Base { y = n; } const d = new D(); return d.x + d.y; }
function unused() { class D extends Base {} return "done"; }
function closure() { return () => { class D extends Base {} return new D() instanceof Base; }; }
function onceEarly() { class D extends Base { static { evaluated++; } } return new D().x; }
function onceLate() { class D extends Base { static s = 2; } return new D().x + D.s; }
function during() { try { class D extends Base {} return new D().x; } catch (e) { return String(e); } }
