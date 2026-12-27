Template literals and string `+` chains of two or three operands with short literals, such as `` `a${i}b` ``, are faster: the operands are passed in registers instead of through memory.
