---
engine: minor
---
Two brand files that lost settings without a word are now refused by name. An engine-native design.md with an indented `---` names that line (#5782); before, every setting after it was dropped. A standard design.md with a blank `fontFamily` names the type style (#5822); before, it built with the default font. The component pages for Code input's cell, Divider, List item and Tag print "1 character", "1 word" and "1 sentence" (#5747). No brand's tokens or colors change.
