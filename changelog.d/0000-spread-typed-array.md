An object spread and `Object.assign` copy the elements and the named properties of a typed array. `{ ...new Float64Array([1.5]) }` was `{}`; only `Uint8Array` and `Buffer` sources were copied.
The indices of a typed array, an array or a string are now copied by number into the elements of the new object, with no key string per element.
