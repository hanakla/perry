Template literals and string `+` chains with a short result are faster: the text is written once, where the new string will be, and a result of at most five ASCII characters takes no heap storage.
