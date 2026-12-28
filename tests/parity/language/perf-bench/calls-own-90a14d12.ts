// perry-test: run-timeout=100
// ns for one method call on a collection that is not a plain Map or Set. Own methods change a process-wide flag, so these rows have a program of their own.
const N = 400000;
const pick = (x: any): any => x;
class SubMap extends Map<any, any> {}
class SubSet extends Set<any> {}
class OverMap extends Map<any, any> { forEach(g: any) { return g(); } }
function sub_map_foreach_0(): any { const m = pick(new SubMap()), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function sub_set_foreach_0(): any { const m = pick(new SubSet()), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function sub_map_get(): any { const m = pick(new SubMap([[1, 1]])); let t: any = 0; for (let i = 0; i < N; i++) { t = m.get(1); } return t; }
function override_map_foreach(): any { const m = pick(new OverMap()), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function own_map_foreach(): any { const m = pick(new Map()), f = () => 1; m.forEach = (g: any) => g(); for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function own_map_get(): any { const m = pick(new Map()); let t: any = 0; m.get = (k: any) => k; for (let i = 0; i < N; i++) { t = m.get(1); } return t; }
function noted_map_foreach_0(): any { const m = pick(new Map()), f = () => 1; m.note = 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function noted_map_get(): any { const m = pick(new Map([[1, 1]])); let t: any = 0; m.note = 1; for (let i = 0; i < N; i++) { t = m.get(1); } return t; }
function proxy_foreach(): any { const m = pick(new Proxy({ forEach(g: any) { return g(); } }, {})), f = () => 1; let t: any = 0; for (let i = 0; i < N; i++) { t = m.forEach(f); } return t; }
function plain_map_foreach_0(): any { const m = new Map(), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
function typed_map_foreach_0(): any { const m = new Map<number, number>(), f = () => 1; for (let i = 0; i < N; i++) { m.forEach(f); } return m.size; }
const rows: [string, () => any][] = [["sub_map_foreach_0", sub_map_foreach_0], ["sub_set_foreach_0", sub_set_foreach_0], ["sub_map_get", sub_map_get], ["override_map_foreach", override_map_foreach], ["own_map_foreach", own_map_foreach], ["own_map_get", own_map_get], ["noted_map_foreach_0", noted_map_foreach_0], ["noted_map_get", noted_map_get], ["proxy_foreach", proxy_foreach], ["plain_map_foreach_0", plain_map_foreach_0], ["typed_map_foreach_0", typed_map_foreach_0]];
const best: Record<string, number> = {};
let sink: any = 0;
for (let r = 0; r < 7; r++) for (const [name, run] of rows) {
  const t = performance.now();
  sink = run();
  const d = (performance.now() - t) * 1e6 / N;
  if (!(best[name] <= d)) best[name] = d;
}
for (const name in best) console.log(name, best[name].toFixed(2));
if (sink === "x") console.log("sink", 0);
