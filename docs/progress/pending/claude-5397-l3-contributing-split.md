## (2026-12-14) — CONTRIBUTING.md §3's gate rationale moves to a reference file (#5397 L3)

§3 was about 17,800 words, and a lane that followed CLAUDE.md's pointer to it to learn which gates to run read all of
it. Almost all of that was the per-gate notes: comment lines under each command in the two gate blocks. Part of #5397.

**What §3 keeps:**
- every command, in the same run order, with the first line of its note;
- `npm run verify` and its flags;
- the docs-only exemption, the pinned Node and tsx, and the subsections on review, adding a gate, a new gate and
  `out/*`.

**What moved to `docs/gates-reference.md`** (#5397 L3), unchanged except that the comment lines are rejoined into
paragraphs:
- each command's full note, under a heading that is the command as §3 writes it, in §3's order;
- the runner's prose: its shards, five properties, what it doesn't do, its environment check and its `GATES` array.

One sentence in §3's opening changed, since it said the rest of the section was the rationale. §§1–7 keep their
numbers, and nothing linked into §3 by anchor.

**Two readers of the moved text follow it:**
- three `test.ts` arms (#4143, #4203) that read a gate's note between two commands now read it from the reference;
- `lint-shape-index.ts`'s citing-file floor names the reference file in place of `CONTRIBUTING.md`, since every
  docs/34 citation in §3 sat in the moved notes.

`lint-doc-gates.ts` and `CLAUDE.md` are untouched (lane L2 has both). Every gate is still named in §3, and
`lint-doc-gates` reads it green. Removing one gate's line from §3 fails it by name.

**Not done here:** keeping only a pointer where a gate's own header already says the same thing. That needs a
gate-by-gate comparison, so each note moved whole.
