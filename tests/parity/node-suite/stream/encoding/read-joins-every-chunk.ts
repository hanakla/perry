// `read()` without a size on a paused stream with an encoding gives the text of
// every buffered chunk, however many there are.
import { Readable } from "node:stream";

for (const count of [1, 2, 32, 33, 40, 1000]) {
  const source = new Readable({ read() {} });
  source.setEncoding("utf8");
  let expected = "";
  for (let i = 0; i < count; i++) {
    const chunk = i % 3 === 0 ? `é${i},` : `${i},`;
    expected += chunk;
    source.push(i % 2 === 0 ? chunk : Buffer.from(chunk));
  }
  source.push(null);
  const text = source.read();
  console.log(count, typeof text, text.length, text === expected, text.slice(-8), source.read());
}
