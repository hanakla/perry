// `new Map()` infers no type. A loop over a const it initializes may read the
// entries by index, but only while that is what the program's own iterator or
// view method would give.
const letters = new Map([[1, "a"], [2, "b"], [3, "c"]]);

// The loop keeps its place across a yield and closes on return().
function* steps(): Generator<unknown> {
  try {
    for (const [k, v] of letters) {
      const sent: unknown = yield k;
      if (sent) yield v + sent;
    }
  } finally {
    console.log("closed");
  }
}
const g = steps();
console.log(g.next().value, g.next("!").value, g.next().value, g.return(0).value, g.next().done);

const ownIterator = new Map([[1, 2]]);
Object.defineProperty(ownIterator, Symbol.iterator, {
  value: function* () {
    yield ["own iterator", 0];
  },
});
for (const [k, v] of ownIterator) console.log(k, v);
for (const v of ownIterator.values()) console.log(v);

const ownView: any = new Map([[1, 2]]);
ownView.values = () => ["own values"];
for (const v of ownView.values()) console.log(v);
for (const [k, v] of ownView) console.log(k, v);
