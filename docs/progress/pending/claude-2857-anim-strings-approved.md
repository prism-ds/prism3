## (2026-12-07) — Animation styles: the left-alone summary lines owner-approved as written (#2857)

#5102 merged Apply Theme's summary lines for the animation styles it leaves alone with their copy marked DRAFT. The owner
approved all four as written (the "Owner decision" comment on #5102, 2026-12-07):

- "Kept your edits to N animation styles: A, B, C. Prism3 didn't rewrite them." (one style: "1 animation style", and
  "rewrite it")
- "‹name›: a style of yours already has this name, so Prism3 left it alone."
- the overflow, "… A, B, C and N more. Prism3 didn't rewrite them."
- "N more styles of yours already have Prism3's names, so Prism3 left them alone."

So the DRAFT markers on them go, and the approval is recorded in their place: `namedFew` and
`animationStylesLeftNotes` in `apps/plugin/src/write-animation-styles.ts`, and the comment over their call in `main.ts`.

### One kept style reads "it"

The owner then decided the singular's last word (the "Owner decision 2026-12-07: singular wording" comment on #5116):
one kept style reads "Kept your edits to 1 animation style: X. Prism3 didn't rewrite it.", and two or more keep "them".
The overflow needs more than three, so it is always "them". `test-write-animation-styles.ts` types both forms by hand,
and reverting the singular to "them" fails its `one kept style reads "rewrite it"` arm by name. That one word is the
only string that moves, so a patch change note carries it.

### What stays DRAFT

Only these four were approved. `animationStylesNote` (the "Animation styles: N (+n)" line and its values not written)
and `NOT_CARRIED`'s edge and distance words keep their DRAFT markers, and so does the `main.ts` comment over
`animationStylesNote`.

### No gate reads these markers

The `DRAFT` checks in `packages/engine/test.ts` (#2648, #2888) read shipped component strings, not plugin source
comments, and `apps/plugin/lint-release-bundle.ts` only mentions DRAFT in a comment, so a marker's removal or return is
visible to review only. The changed `main.ts` comment does ship, though: the unminified dev bundle keeps it, so
`lint-us-english` reads its text, as the #5116 review's mutation M1 showed. `test-write-animation-styles.ts` types the
four strings by hand, which is the check that no text moved beyond the singular's "it".
