const pick = (x: any): any => x;
console.log(pick(process.hrtime.bigint()).toString().length > 0);
