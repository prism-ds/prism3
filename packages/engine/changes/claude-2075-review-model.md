---
engine: minor
---
The file-scan review model (#2075 S1). `file-review.ts` turns a seed into the picks a designer reviews. Each pick has a class, a band capped by the corpus record, its top three evidence lines and a confirm state. The color picks also carry their ranked candidates. The draft is usable only when no pick is open. The confirmed draft goes through the normal compile and contrast checks, and the review writes the `prism3-inference/0.1` sidecar and a `design.md` with one provenance comment per value. The seed now also returns its color candidates and the file's colors, and every evidence line carries its layer count.
