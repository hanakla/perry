A loop that builds a string with `s = s + "[" + x + "]"` grows it in place for every kind of piece. A short literal or a number made it copy the whole string each time.
