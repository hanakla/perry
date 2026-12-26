An array field that a constructor fills with `push` no longer reads as garbage or crashes after the array moved, when the object never leaves the function that creates it.
