## (2026-12-24) — A build asks for each font once, not once for every text (part of #6121)

**What changed.** Building a component asked Figma to load the font of every text in every variant, 1,152 times for Button's one
font. `main.ts` now hands the executor a host whose `loadFontAsync` is the run's own (`fontLoader`, `host-lookups.ts`), kept for
the sets that run builds. The executor's code is untouched, so `EXECUTOR_REVISION` stays where it is.

**Why / what a diff cannot show.** All 72 sets built one at a time on the test stand-in go from 9,154 loads to 43. Each was built
both ways, and every layer and every line the build says are the same. A font Figma refuses is still asked for by each text, so
a missing font is reported for each one.

**What is left of #6121.** The larger half, about a million name reads at the end of Button's build, is inside the executor and
needs a revision of its own. An update asks for its fonts through its own code and is not changed here.
