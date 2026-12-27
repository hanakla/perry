'use strict';
// Element stores into arrays that survived collections: the stored value is
// old, new, a string or a number, and each array is read back after more
// collections.
const N = 3000;
const olds: any[] = [], slots: any[] = [], fresh: any[] = [], mixed: any[] = [];
for (let i = 0; i < N; i++) {
    olds.push({ n: i, s: 'old value ' + i });
    slots.push(null);
    fresh.push(null);
    mixed.push(i);
}
function churn(rounds: number): number {
    let t = 0;
    for (let r = 0; r < rounds; r++) {
        const scratch: any[] = [];
        for (let i = 0; i < 4000; i++) scratch.push({ n: i, s: 'young value ' + i });
        t += scratch[r % 4000].n;
    }
    return t;
}
let sum = churn(40);
for (let round = 0; round < 6; round++) {
    for (let i = 0; i < N; i++) slots[i] = olds[(i + round) % N];
    for (let i = 0; i < N; i++) fresh[i] = { n: i + round, s: 'new value ' + i };
    for (let i = 0; i < N; i++) {
        const k = (i + round) % 4;
        mixed[i] = k === 0 ? olds[i] : k === 1 ? { n: -i } : k === 2 ? 'text ' + i : i + 0.5;
    }
    sum += churn(8);
    for (let i = 0; i < N; i++) {
        sum += slots[i].n + slots[i].s.length + fresh[i].n + fresh[i].s.length;
        const m = mixed[i];
        sum += typeof m === 'object' ? m.n : typeof m === 'string' ? m.length : m;
    }
}
// Holes below the length of an array that held only objects are filled with
// numbers and with objects, in a grown array and in a literal.
function fill(a: any[], i: number, v: any) { a[i] = v; }
const holed: any[] = [];
for (let i = 0; i < 64; i++) holed.push({ n: i });
holed.length = 96;
const literal: any[] = [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }];
for (let round = 0; round < 4; round++) {
    for (let i = 64; i < 96; i++) fill(holed, i, (i + round) % 2 ? i + 0.25 : { n: i });
    delete holed[3 + round];
    fill(holed, 3 + round, round % 2 ? { n: -round } : 7.5);
    delete literal[round];
    fill(literal, round, round % 2 ? 'text ' + round : round + 0.5);
    sum += churn(8);
    for (const m of holed) sum += typeof m === 'object' ? m.n : m;
    for (const m of literal) sum += typeof m === 'object' ? m.n : typeof m === 'string' ? m.length : m;
    holed.length = 64;
    holed.length = 96;
}
console.log(slots.length, fresh.length, mixed.length, holed.length, literal.join('|'), slots[N - 1].n, fresh[0].s, sum);
