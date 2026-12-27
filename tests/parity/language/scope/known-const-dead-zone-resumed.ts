// A `const` of a `switch` case keeps its value while the function waits at a
// `yield` or an `await`: a use after the wait does not throw. A use in another
// case, where the declaration did not run, throws after a wait too.
const attempt = async (name: string, run: () => unknown): Promise<void> => {
  try {
    console.log(name, String(await run()));
  } catch (error) {
    console.log(name, (error as Error).name, (error as Error).message);
  }
};
const collect = async (values: any): Promise<string> => {
  const seen: unknown[] = [];
  for await (const value of values) seen.push(value);
  return seen.join(" ");
};
function add(a: number, b: number): number {
  return a + b;
}
const numbers = new Float64Array(64).fill(3);

function* generatorKey(op: number): Generator<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const KEY = "name";
      yield "wait";
      target[KEY] = op;
      break;
    default:
      yield "wait";
      target[KEY] = op;
  }
  yield `${JSON.stringify(target)} ${result}`;
}
function* generatorElement(op: number): Generator<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const SIZES = [10, 20];
      yield "wait";
      result = SIZES[1];
      break;
    default:
      yield "wait";
      result = SIZES[1];
  }
  yield `${JSON.stringify(target)} ${result}`;
}
function* generatorCallee(op: number): Generator<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const f = add;
      yield "wait";
      result = f(op, 2);
      break;
    default:
      yield "wait";
      result = f(op, 2);
  }
  yield `${JSON.stringify(target)} ${result}`;
}
function* generatorBound(op: number): Generator<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const WIDTH = 8;
      yield "wait";
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j < WIDTH; j++) {
          result += numbers[i * 8 + j];
        }
      }
      break;
    default:
      yield "wait";
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j < WIDTH; j++) {
          result += numbers[i * 8 + j];
        }
      }
  }
  yield `${JSON.stringify(target)} ${result}`;
}
async function asyncKey(op: number): Promise<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const KEY = "name";
      await null;
      target[KEY] = op;
      break;
    default:
      await null;
      target[KEY] = op;
  }
  return `${JSON.stringify(target)} ${result}`;
}
async function asyncElement(op: number): Promise<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const SIZES = [10, 20];
      await null;
      result = SIZES[1];
      break;
    default:
      await null;
      result = SIZES[1];
  }
  return `${JSON.stringify(target)} ${result}`;
}
async function asyncCallee(op: number): Promise<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const f = add;
      await null;
      result = f(op, 2);
      break;
    default:
      await null;
      result = f(op, 2);
  }
  return `${JSON.stringify(target)} ${result}`;
}
async function asyncBound(op: number): Promise<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const WIDTH = 8;
      await null;
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j < WIDTH; j++) {
          result += numbers[i * 8 + j];
        }
      }
      break;
    default:
      await null;
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j < WIDTH; j++) {
          result += numbers[i * 8 + j];
        }
      }
  }
  return `${JSON.stringify(target)} ${result}`;
}
async function* asyncGeneratorKey(op: number): AsyncGenerator<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const KEY = "name";
      yield "wait";
      await null;
      target[KEY] = op;
      break;
    default:
      yield "wait";
      await null;
      target[KEY] = op;
  }
  yield `${JSON.stringify(target)} ${result}`;
}
async function* asyncGeneratorElement(op: number): AsyncGenerator<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const SIZES = [10, 20];
      yield "wait";
      await null;
      result = SIZES[1];
      break;
    default:
      yield "wait";
      await null;
      result = SIZES[1];
  }
  yield `${JSON.stringify(target)} ${result}`;
}
async function* asyncGeneratorCallee(op: number): AsyncGenerator<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const f = add;
      yield "wait";
      await null;
      result = f(op, 2);
      break;
    default:
      yield "wait";
      await null;
      result = f(op, 2);
  }
  yield `${JSON.stringify(target)} ${result}`;
}
async function* asyncGeneratorBound(op: number): AsyncGenerator<unknown> {
  const target: any = {};
  let result = 0;
  switch (op) {
    case 0:
      const WIDTH = 8;
      yield "wait";
      await null;
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j < WIDTH; j++) {
          result += numbers[i * 8 + j];
        }
      }
      break;
    default:
      yield "wait";
      await null;
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j < WIDTH; j++) {
          result += numbers[i * 8 + j];
        }
      }
  }
  yield `${JSON.stringify(target)} ${result}`;
}
// A `switch` that runs to its end between two waits has a dead zone each time.
async function betweenWaits(ops: number[]): Promise<string> {
  const results: string[] = [];
  for (const op of ops) {
    await null;
    try {
      switch (op) {
        case 0:
          const SIZES = [10, 20];
          results.push(String(SIZES[0]));
          break;
        default:
          results.push(String(SIZES[1]));
      }
    } catch (error) {
      results.push((error as Error).name);
    }
  }
  return results.join(" ");
}

for (const op of [0, 1]) {
  await attempt(`generatorKey ${op}`, () => collect(generatorKey(op)));
  await attempt(`generatorElement ${op}`, () => collect(generatorElement(op)));
  await attempt(`generatorCallee ${op}`, () => collect(generatorCallee(op)));
  await attempt(`generatorBound ${op}`, () => collect(generatorBound(op)));
  await attempt(`asyncKey ${op}`, () => asyncKey(op));
  await attempt(`asyncElement ${op}`, () => asyncElement(op));
  await attempt(`asyncCallee ${op}`, () => asyncCallee(op));
  await attempt(`asyncBound ${op}`, () => asyncBound(op));
  await attempt(`asyncGeneratorKey ${op}`, () => collect(asyncGeneratorKey(op)));
  await attempt(`asyncGeneratorElement ${op}`, () => collect(asyncGeneratorElement(op)));
  await attempt(`asyncGeneratorCallee ${op}`, () => collect(asyncGeneratorCallee(op)));
  await attempt(`asyncGeneratorBound ${op}`, () => collect(asyncGeneratorBound(op)));
}
await attempt("between waits", () => betweenWaits([0, 1, 0, 1]));
export {};
