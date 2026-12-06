---
engine: patch
---
Update file keeps one deprecation prefix on a member whose description was empty (#5010). Figma trims a description's trailing space, so the prefix was not recognized on the next run and was written again. The prefix is now recognized with or without the space and is written without a trailing space when nothing follows it. A description that already carries the prefix twice is listed in the check and rewritten with one. No emission changes.
