A full collection reclaims a block that holds only dead typed array and `Buffer` views without visiting each of them, because a view has nothing to release.
