// perry-test: run-timeout=100
// `subarray` on a receiver typed `any`, one kind per loop.
const time = (a: any): string => {
  let best = Infinity, n = 0
  for (let r = 0; r < 30; r++) { const t = performance.now(); for (let k = 0; k < 200; k++) for (let i = 0; i < 200; i++) n += a.subarray(i, i + 4).length; best = Math.min(best, (performance.now() - t) / 200) }
  return n < 0 ? '' : (best * 1000).toFixed(2)
}
console.log('any f32 subarray'.padEnd(22), time(new Float32Array(2000)), 'us')
console.log('any f64 subarray'.padEnd(22), time(new Float64Array(2000)), 'us')
console.log('any u8 subarray'.padEnd(22), time(new Uint8Array(2000)), 'us')
