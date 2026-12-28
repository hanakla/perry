// perry-test: run-timeout=100
// The TypeError of a call whose member is missing or no function, for each kind of byte object and form of receiver.
function show(label: string, run: () => unknown) {
  let out: string;
  try {
    out = "returned " + String(run());
  } catch (e) {
    out = (e as Error).name + ": " + (e as Error).message;
  }
  console.log(label + " | " + out);
}
const pick = (x: any): any => x;

function uint8arrayCalls(typed: Uint8Array, view: any) {
  const box = { field: view, typedField: typed };
  const list = [view];
  const get = (): any => view;
  const getTyped = (): Uint8Array => typed;
  const holder = new (class {
    own: Uint8Array = typed;
    run() { (this.own as any).missing(); }
  })();
  show("Uint8Array variable", () => view.missing());
  show("Uint8Array typed variable", () => (typed as any).missing());
  show("Uint8Array field", () => box.field.missing());
  show("Uint8Array typed field", () => (box.typedField as any).missing());
  show("Uint8Array element", () => list[0].missing());
  show("Uint8Array result", () => get().missing());
  show("Uint8Array typed result", () => (getTyped() as any).missing());
  show("Uint8Array this field", () => holder.run());
  show("Uint8Array new", () => (new Uint8Array(2) as any).missing());
  show("Uint8Array argument", () => view.missing(1, 2));
  show("Uint8Array spread", () => view.missing(...[1, 2]));
  show("Uint8Array computed name", () => view["missing"]());
  show("Uint8Array dynamic name", () => view[pick("missing")]());
  show("Uint8Array optional", () => view?.missing());
  show("Uint8Array length", () => view.length());
  show("Uint8Array typed length", () => (typed as any).length());
  show("Uint8Array byteLength", () => view.byteLength());
  show("Uint8Array push", () => view.push(1));
  show("Uint8Array typed push", () => (typed as any).push(1));
  show("Uint8Array flat", () => box.field.flat());
  show("Uint8Array charCodeAt", () => view.charCodeAt(0));
  show("Uint8Array getInt8 of other", () => view.subarrayOf(0));
  view.number = 1;
  view.nothing = undefined;
  view.object = {};
  show("Uint8Array own number", () => view.number());
  show("Uint8Array own undefined", () => view.nothing());
  show("Uint8Array own object", () => box.field.object());
  show("Uint8Array own null", () => { view.none = null; view.none(); });
}
uint8arrayCalls(new Uint8Array(2), new Uint8Array(2));

function bufferCalls(typed: Buffer, view: any) {
  const box = { field: view, typedField: typed };
  const list = [view];
  const get = (): any => view;
  const getTyped = (): Buffer => typed;
  const holder = new (class {
    own: Buffer = typed;
    run() { (this.own as any).missing(); }
  })();
  show("Buffer variable", () => view.missing());
  show("Buffer typed variable", () => (typed as any).missing());
  show("Buffer field", () => box.field.missing());
  show("Buffer typed field", () => (box.typedField as any).missing());
  show("Buffer element", () => list[0].missing());
  show("Buffer result", () => get().missing());
  show("Buffer typed result", () => (getTyped() as any).missing());
  show("Buffer this field", () => holder.run());
  show("Buffer new", () => (Buffer.alloc(2) as any).missing());
  show("Buffer argument", () => view.missing(1, 2));
  show("Buffer spread", () => view.missing(...[1, 2]));
  show("Buffer computed name", () => view["missing"]());
  show("Buffer dynamic name", () => view[pick("missing")]());
  show("Buffer optional", () => view?.missing());
  show("Buffer length", () => view.length());
  show("Buffer typed length", () => (typed as any).length());
  show("Buffer byteLength", () => view.byteLength());
  show("Buffer push", () => view.push(1));
  show("Buffer typed push", () => (typed as any).push(1));
  show("Buffer flat", () => box.field.flat());
  show("Buffer charCodeAt", () => view.charCodeAt(0));
  show("Buffer getInt8 of other", () => view.subarrayOf(0));
  view.number = 1;
  view.nothing = undefined;
  view.object = {};
  show("Buffer own number", () => view.number());
  show("Buffer own undefined", () => view.nothing());
  show("Buffer own object", () => box.field.object());
  show("Buffer own null", () => { view.none = null; view.none(); });
}
bufferCalls(Buffer.alloc(2), Buffer.alloc(2));

function int8arrayCalls(typed: Int8Array, view: any) {
  const box = { field: view, typedField: typed };
  const list = [view];
  const get = (): any => view;
  const getTyped = (): Int8Array => typed;
  const holder = new (class {
    own: Int8Array = typed;
    run() { (this.own as any).missing(); }
  })();
  show("Int8Array variable", () => view.missing());
  show("Int8Array typed variable", () => (typed as any).missing());
  show("Int8Array field", () => box.field.missing());
  show("Int8Array typed field", () => (box.typedField as any).missing());
  show("Int8Array element", () => list[0].missing());
  show("Int8Array result", () => get().missing());
  show("Int8Array typed result", () => (getTyped() as any).missing());
  show("Int8Array this field", () => holder.run());
  show("Int8Array new", () => (new Int8Array(2) as any).missing());
  show("Int8Array argument", () => view.missing(1, 2));
  show("Int8Array spread", () => view.missing(...[1, 2]));
  show("Int8Array computed name", () => view["missing"]());
  show("Int8Array dynamic name", () => view[pick("missing")]());
  show("Int8Array optional", () => view?.missing());
  show("Int8Array length", () => view.length());
  show("Int8Array typed length", () => (typed as any).length());
  show("Int8Array byteLength", () => view.byteLength());
  show("Int8Array push", () => view.push(1));
  show("Int8Array typed push", () => (typed as any).push(1));
  show("Int8Array flat", () => box.field.flat());
  show("Int8Array charCodeAt", () => view.charCodeAt(0));
  show("Int8Array getInt8 of other", () => view.subarrayOf(0));
  view.number = 1;
  view.nothing = undefined;
  view.object = {};
  show("Int8Array own number", () => view.number());
  show("Int8Array own undefined", () => view.nothing());
  show("Int8Array own object", () => box.field.object());
  show("Int8Array own null", () => { view.none = null; view.none(); });
}
int8arrayCalls(new Int8Array(2), new Int8Array(2));

function float64arrayCalls(typed: Float64Array, view: any) {
  const box = { field: view, typedField: typed };
  const list = [view];
  const get = (): any => view;
  const getTyped = (): Float64Array => typed;
  const holder = new (class {
    own: Float64Array = typed;
    run() { (this.own as any).missing(); }
  })();
  show("Float64Array variable", () => view.missing());
  show("Float64Array typed variable", () => (typed as any).missing());
  show("Float64Array field", () => box.field.missing());
  show("Float64Array typed field", () => (box.typedField as any).missing());
  show("Float64Array element", () => list[0].missing());
  show("Float64Array result", () => get().missing());
  show("Float64Array typed result", () => (getTyped() as any).missing());
  show("Float64Array this field", () => holder.run());
  show("Float64Array new", () => (new Float64Array(2) as any).missing());
  show("Float64Array argument", () => view.missing(1, 2));
  show("Float64Array spread", () => view.missing(...[1, 2]));
  show("Float64Array computed name", () => view["missing"]());
  show("Float64Array dynamic name", () => view[pick("missing")]());
  show("Float64Array optional", () => view?.missing());
  show("Float64Array length", () => view.length());
  show("Float64Array typed length", () => (typed as any).length());
  show("Float64Array byteLength", () => view.byteLength());
  show("Float64Array push", () => view.push(1));
  show("Float64Array typed push", () => (typed as any).push(1));
  show("Float64Array flat", () => box.field.flat());
  show("Float64Array charCodeAt", () => view.charCodeAt(0));
  show("Float64Array getInt8 of other", () => view.subarrayOf(0));
  view.number = 1;
  view.nothing = undefined;
  view.object = {};
  show("Float64Array own number", () => view.number());
  show("Float64Array own undefined", () => view.nothing());
  show("Float64Array own object", () => box.field.object());
  show("Float64Array own null", () => { view.none = null; view.none(); });
}
float64arrayCalls(new Float64Array(2), new Float64Array(2));

function bigint64arrayCalls(typed: BigInt64Array, view: any) {
  const box = { field: view, typedField: typed };
  const list = [view];
  const get = (): any => view;
  const getTyped = (): BigInt64Array => typed;
  const holder = new (class {
    own: BigInt64Array = typed;
    run() { (this.own as any).missing(); }
  })();
  show("BigInt64Array variable", () => view.missing());
  show("BigInt64Array typed variable", () => (typed as any).missing());
  show("BigInt64Array field", () => box.field.missing());
  show("BigInt64Array typed field", () => (box.typedField as any).missing());
  show("BigInt64Array element", () => list[0].missing());
  show("BigInt64Array result", () => get().missing());
  show("BigInt64Array typed result", () => (getTyped() as any).missing());
  show("BigInt64Array this field", () => holder.run());
  show("BigInt64Array new", () => (new BigInt64Array(2) as any).missing());
  show("BigInt64Array argument", () => view.missing(1, 2));
  show("BigInt64Array spread", () => view.missing(...[1, 2]));
  show("BigInt64Array computed name", () => view["missing"]());
  show("BigInt64Array dynamic name", () => view[pick("missing")]());
  show("BigInt64Array optional", () => view?.missing());
  show("BigInt64Array length", () => view.length());
  show("BigInt64Array typed length", () => (typed as any).length());
  show("BigInt64Array byteLength", () => view.byteLength());
  show("BigInt64Array push", () => view.push(1));
  show("BigInt64Array typed push", () => (typed as any).push(1));
  show("BigInt64Array flat", () => box.field.flat());
  show("BigInt64Array charCodeAt", () => view.charCodeAt(0));
  show("BigInt64Array getInt8 of other", () => view.subarrayOf(0));
  view.number = 1;
  view.nothing = undefined;
  view.object = {};
  show("BigInt64Array own number", () => view.number());
  show("BigInt64Array own undefined", () => view.nothing());
  show("BigInt64Array own object", () => box.field.object());
  show("BigInt64Array own null", () => { view.none = null; view.none(); });
}
bigint64arrayCalls(new BigInt64Array(2), new BigInt64Array(2));

function dataviewCalls(typed: DataView, view: any) {
  const box = { field: view, typedField: typed };
  const list = [view];
  const get = (): any => view;
  const getTyped = (): DataView => typed;
  const holder = new (class {
    own: DataView = typed;
    run() { (this.own as any).missing(); }
  })();
  show("DataView variable", () => view.missing());
  show("DataView typed variable", () => (typed as any).missing());
  show("DataView field", () => box.field.missing());
  show("DataView typed field", () => (box.typedField as any).missing());
  show("DataView element", () => list[0].missing());
  show("DataView result", () => get().missing());
  show("DataView typed result", () => (getTyped() as any).missing());
  show("DataView this field", () => holder.run());
  show("DataView new", () => (new DataView(new ArrayBuffer(8)) as any).missing());
  show("DataView argument", () => view.missing(1, 2));
  show("DataView spread", () => view.missing(...[1, 2]));
  show("DataView computed name", () => view["missing"]());
  show("DataView dynamic name", () => view[pick("missing")]());
  show("DataView optional", () => view?.missing());
  show("DataView length", () => view.length());
  show("DataView typed length", () => (typed as any).length());
  show("DataView byteLength", () => view.byteLength());
  show("DataView push", () => view.push(1));
  show("DataView typed push", () => (typed as any).push(1));
  show("DataView flat", () => box.field.flat());
  show("DataView charCodeAt", () => view.charCodeAt(0));
  show("DataView getInt8 of other", () => view.subarrayOf(0));
  view.number = 1;
  view.nothing = undefined;
  view.object = {};
  show("DataView own number", () => view.number());
  show("DataView own undefined", () => view.nothing());
  show("DataView own object", () => box.field.object());
  show("DataView own null", () => { view.none = null; view.none(); });
}
dataviewCalls(new DataView(new ArrayBuffer(8)), new DataView(new ArrayBuffer(8)));

function arraybufferCalls(typed: ArrayBuffer, view: any) {
  const box = { field: view, typedField: typed };
  const list = [view];
  const get = (): any => view;
  const getTyped = (): ArrayBuffer => typed;
  const holder = new (class {
    own: ArrayBuffer = typed;
    run() { (this.own as any).missing(); }
  })();
  show("ArrayBuffer variable", () => view.missing());
  show("ArrayBuffer typed variable", () => (typed as any).missing());
  show("ArrayBuffer field", () => box.field.missing());
  show("ArrayBuffer typed field", () => (box.typedField as any).missing());
  show("ArrayBuffer element", () => list[0].missing());
  show("ArrayBuffer result", () => get().missing());
  show("ArrayBuffer typed result", () => (getTyped() as any).missing());
  show("ArrayBuffer this field", () => holder.run());
  show("ArrayBuffer new", () => (new ArrayBuffer(8) as any).missing());
  show("ArrayBuffer argument", () => view.missing(1, 2));
  show("ArrayBuffer spread", () => view.missing(...[1, 2]));
  show("ArrayBuffer computed name", () => view["missing"]());
  show("ArrayBuffer dynamic name", () => view[pick("missing")]());
  show("ArrayBuffer optional", () => view?.missing());
  show("ArrayBuffer length", () => view.length());
  show("ArrayBuffer typed length", () => (typed as any).length());
  show("ArrayBuffer byteLength", () => view.byteLength());
  show("ArrayBuffer push", () => view.push(1));
  show("ArrayBuffer typed push", () => (typed as any).push(1));
  show("ArrayBuffer flat", () => box.field.flat());
  show("ArrayBuffer charCodeAt", () => view.charCodeAt(0));
  show("ArrayBuffer getInt8 of other", () => view.subarrayOf(0));
  view.number = 1;
  view.nothing = undefined;
  view.object = {};
  show("ArrayBuffer own number", () => view.number());
  show("ArrayBuffer own undefined", () => view.nothing());
  show("ArrayBuffer own object", () => box.field.object());
  show("ArrayBuffer own null", () => { view.none = null; view.none(); });
}
arraybufferCalls(new ArrayBuffer(8), new ArrayBuffer(8));

function sharedarraybufferCalls(typed: SharedArrayBuffer, view: any) {
  const box = { field: view, typedField: typed };
  const list = [view];
  const get = (): any => view;
  const getTyped = (): SharedArrayBuffer => typed;
  const holder = new (class {
    own: SharedArrayBuffer = typed;
    run() { (this.own as any).missing(); }
  })();
  show("SharedArrayBuffer variable", () => view.missing());
  show("SharedArrayBuffer typed variable", () => (typed as any).missing());
  show("SharedArrayBuffer field", () => box.field.missing());
  show("SharedArrayBuffer typed field", () => (box.typedField as any).missing());
  show("SharedArrayBuffer element", () => list[0].missing());
  show("SharedArrayBuffer result", () => get().missing());
  show("SharedArrayBuffer typed result", () => (getTyped() as any).missing());
  show("SharedArrayBuffer this field", () => holder.run());
  show("SharedArrayBuffer new", () => (new SharedArrayBuffer(8) as any).missing());
  show("SharedArrayBuffer argument", () => view.missing(1, 2));
  show("SharedArrayBuffer spread", () => view.missing(...[1, 2]));
  show("SharedArrayBuffer computed name", () => view["missing"]());
  show("SharedArrayBuffer dynamic name", () => view[pick("missing")]());
  show("SharedArrayBuffer optional", () => view?.missing());
  show("SharedArrayBuffer length", () => view.length());
  show("SharedArrayBuffer typed length", () => (typed as any).length());
  show("SharedArrayBuffer byteLength", () => view.byteLength());
  show("SharedArrayBuffer push", () => view.push(1));
  show("SharedArrayBuffer typed push", () => (typed as any).push(1));
  show("SharedArrayBuffer flat", () => box.field.flat());
  show("SharedArrayBuffer charCodeAt", () => view.charCodeAt(0));
  show("SharedArrayBuffer getInt8 of other", () => view.subarrayOf(0));
  view.number = 1;
  view.nothing = undefined;
  view.object = {};
  show("SharedArrayBuffer own number", () => view.number());
  show("SharedArrayBuffer own undefined", () => view.nothing());
  show("SharedArrayBuffer own object", () => box.field.object());
  show("SharedArrayBuffer own null", () => { view.none = null; view.none(); });
}
sharedarraybufferCalls(new SharedArrayBuffer(8), new SharedArrayBuffer(8));
