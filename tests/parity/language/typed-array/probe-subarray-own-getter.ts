let shared = 0
const own = new Uint8Array(8)
Object.defineProperty(own, 'subarray', { get() { shared = 5; return (n: number) => 'got ' + n } })
console.log(own.subarray(shared))
