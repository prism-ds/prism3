## (2026-12-26) — A build finds a variant where it last was, not by reading every name (#6121)

**What changed.** Once a set's variants are linked, the executor looks each one up by name, and read half the set's names to find it.
`liveMember` now remembers where each name was and which node was there, and uses that child only if it is still that node under that
name (`stillAt`). `nestOf` does the same for a nested component's variant, so it is searched for once a build. The names of
the file's components are read once a build.

**Why / what a diff cannot show.** Counted on the test stand-in, before and after, in names read off layers: a Button build 1,198,887
and 245,387; every component built 10,139,161 and 4,523,331; a Button update keeping 30 edits 1,634,985 and 680,239. The stand-in's
own reads are in both numbers. The layers and every line the run says are the same in all three.

- **The set is still read at every lookup** (#1473, #1516). Only the place is remembered, so a variant that was renamed, moved,
  replaced or deleted sends the lookup back to all the names.
- **The name alone isn't enough.** The issue's patch checked the name only. Copy a variant and delete one above it, and the copy stands
  where its original was, under the same name. The build then links the copy. So the node's id is checked too.
- **A copy placed above its original was already taken for it**, since the first of two equal names won. The one the build found
  before now wins.
- **A nested variant that isn't found is asked for again each time**, so one that gets its name back during the build is used again.

**The revision is 103, and it redraws no set.** `lint-executor-reach.ts` measures that.

**What is left.** 221,184 of Button's remaining 245,387 names are read in `reactions.ts`: reading one variant's prototype links reads
the name of every variant in its set. The check before an update does it too (#6606). The fresh search for icons to offer in a swap is
kept as it was: it is fresh on purpose (#4164).
