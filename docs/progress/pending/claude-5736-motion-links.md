## (2026-12-22) — Opening a file checks its motion links (#5736)

**What changed.** The read at open takes the `motion` collection, and `verifySeed` fails on a motion link whose target is gone, under the name `motionAliasesResolve` (DRAFT). It fails rather than notes, as the owner decided for size and font links (#5713, A).

**Why / what a diff cannot show.**
- **Two targets sit outside `motion`.** `distance/nudge` links to `space/100`, so the check resolves against the size rows. A second brand with its own tempo routes its durations through `brand/motion/*`, so the check covers those twins. The size check used to count a broken one of those as its own; now it doesn't.
- **What it costs, measured on the in-memory file.** No extra host call: still one collections list and one variables list. Property reads at open go from 46,912 to 49,119 for Prism3 (4.7% more), 18,833 to 19,912 for Aurora (5.7%) and 18,208 to 19,264 for Harbor (5.8%). Most of the addition is the pass that finds the rows, one read per variable in the file, as every other axis does; each of the 128 to 132 motion rows then costs two. The rows leave out scopes and publishing, because no check reads them. Time in real Figma wasn't measured.
- **A curve's value isn't kept.** An EASING literal is an object the snapshot has no shape for, and nothing checks one. Its links are.

**Not done.** The other axes each make their own pass over every variable, which is most of the read (35,118 of Prism3's 49,119). Grouping the variables by collection once would remove most of it, but that's a different change.
