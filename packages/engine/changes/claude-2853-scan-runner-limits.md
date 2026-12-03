---
engine: patch
---
The file facts scan can run in pieces: `scanFactsPart`, `mergeFactsParts` and `assembleFacts` (#2853) split the one-pass scan so a host with an execution deadline can scan page by page and join the parts elsewhere, to the same report. `scanFileFacts` returns the same bytes as before.
