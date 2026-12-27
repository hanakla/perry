`push` with several arguments stores them in one step on a plain array, and the runtime append skips the bookkeeping that would change nothing.
