'use strict';
// `===` and `!==` between values that are held by reference, where neither
// operand's kind is known when the comparison is compiled.
function same(a: any, b: any): boolean { return a === b; }
function differ(a: any, b: any): boolean { return a !== b; }
const out: string[] = [];
function row(name: string, a: any, b: any) { out.push(name + ' ' + same(a, b) + ' ' + differ(a, b) + ' ' + same(b, a)); }

// An array and a reference to it that was taken before it grew.
const grown: any[] = [];
const before = grown;
const holder = { list: grown };
const inArray = [grown];
const wrapped = Object(grown);
for (let i = 0; i < 5000; i++) grown.push({ i });
row('grown alias', grown, before);
row('grown field', grown, holder.list);
row('grown element', grown, inArray[0]);
row('grown wrapped', grown, wrapped);
row('grown other', grown, [grown[0]]);
row('grown twice', before, holder.list);

const plain = { v: 1 }, twin = { v: 1 };
row('objects', plain, twin);
row('object self', plain, plain);
row('functions', () => 1, () => 1);
row('arrays', [], []);
row('object array', plain, [plain]);

const sym = Symbol('s'), other = Symbol('s');
row('symbol self', sym, sym);
row('symbols', sym, other);
row('symbol for', Symbol.for('k'), Symbol.for('k'));
row('symbol object', sym, plain);

const proxy = new Proxy(plain, {});
row('proxy target', proxy, plain);
row('proxy self', proxy, proxy);
row('proxies', proxy, new Proxy(plain, {}));

const map = new Map(), set = new Set(), date = new Date(0), re = /a/, bytes = new Uint8Array(4), buffer = new ArrayBuffer(4), promise = Promise.resolve(1);
const natives: [string, any, any][] = [
    ['map', map, new Map()], ['set', set, new Set()], ['date', date, new Date(0)], ['regexp', re, /a/],
    ['bytes', bytes, new Uint8Array(4)], ['buffer', buffer, new ArrayBuffer(4)], ['promise', promise, Promise.resolve(1)],
    ['headers', new Headers(), new Headers()], ['url', new URL('http://a/'), new URL('http://a/')], ['text encoder', new TextEncoder(), new TextEncoder()],
];
for (const [name, a, b] of natives) { row(name, a, b); row(name + ' self', a, a); row(name + ' object', a, plain); }

row('bigints', 12345678901234567890n, BigInt('12345678901234567890'));
row('bigints differ', 12345678901234567890n, 12345678901234567891n);
row('bigint number', 1n, 1);
row('bigint object', 1n, plain);

const long = 'a string that is too long to be stored inline';
row('strings', long, ['a string that is too long', ' to be stored inline'].join(''));
row('strings differ', long, long + '!');
row('short strings', 'abc', ['a', 'bc'].join(''));
row('short heap', 'perry', JSON.parse('{"k":"perry"}').k);
row('string object', long, plain);
row('string symbol', 'abc', sym);

row('null undefined', null, undefined);
row('null object', null, plain);
row('number object', 1, plain);
row('zeros', 0, -0);
row('nans', NaN, NaN);
row('booleans', true, plain);

// The same comparisons after the operands moved and grew old.
let sink = 0;
for (let r = 0; r < 60; r++) { const scratch: any[] = []; for (let i = 0; i < 4000; i++) scratch.push({ i, s: 'young ' + i }); sink += scratch[r].i; }
for (let i = 0; i < 3000; i++) grown.push({ i });
row('old grown alias', grown, before);
row('old grown field', grown, holder.list);
row('old grown wrapped', grown, wrapped);
row('old objects', plain, twin);
row('old symbols', sym, other);
row('old proxy target', proxy, plain);
let count = 0;
for (let i = 0; i < grown.length; i++) { if (grown[i] !== plain) count++; if (grown[i] === grown[i]) count++; if (before[i] === grown[i]) count++; }
console.log(out.join('\n'));
console.log(count, sink, grown.length);
