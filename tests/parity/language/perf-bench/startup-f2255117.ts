// perry-test: run-timeout=100
const ready = performance.now()
const words = ['a', 'b', 'c'].map((word) => word + ready.toFixed(0)).join()
if (words === '') console.log(words)
console.log('no typed array, us since the process began:', (ready * 1000).toFixed(1))
