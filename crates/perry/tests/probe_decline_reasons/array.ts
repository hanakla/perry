const pick = (x: any): any => x;
const a = pick([1, 2]); let n = 0;
a.forEach((v: any) => { n += v; }, null); console.log(n);
