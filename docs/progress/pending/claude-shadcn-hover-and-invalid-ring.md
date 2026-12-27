## (2026-12-27) — In the shadcn/ui theme, buttons hover in the brand's color and a field with an error shows focus (#6071, #6164)

**Engine {{ENGINE_VERSION}}. What changed.** A solid Button hovers in the brand's own hover fill, where stock shadcn/ui fades the fill and its label
(owner decision A on #6071). An invalid field's ring is red at full strength in focus (owner decision A on #6164).

**Dark uses a second red.** The rule sketched on #6164 was `--destructive` in both modes. In dark that clears the page (3.9:1) but not the ring the field
already wears at rest: 2.25 to 2.5:1, because stock draws that one at 40% there. Dark therefore reads `--text-color-destructive-value`, the red the theme
already gives error text, at 4.4:1 or more from the resting ring. Light is `--destructive`, as decided.

**The selectors follow shadcn's own invalid classes,** not `[aria-invalid]:focus-visible`, so a ring a project sets itself is left alone. The wrappers that
draw the ring for a field inside them are named one by one. Matching any focused element that holds an invalid field would have turned a focused
scroll area red.

**A brand that keeps its exact color** has two main buttons. The Button component hovers by the rule #5976 added, which needs its `data-slot`. A link drawn with
`buttonVariants()` has no `data-slot` and wears the darker `primary`, so it takes that step's own hover fill. The new rule skips the first, because in `.dark` it
would outrank it.

**The older delete button's label is stock's white,** not the brand's. A red brand's hover fill in dark is pale and takes a dark label, so white on it was 1.7:1 until the hover
rule set the label too (found in review). No committed brand shows it, so the check measures a made-up red one.

**The check.** `lint-shadcn-contrast` draws the default and destructive Button of every pinned style, hovered, and holds the fill to the emitted role. It draws every
pinned invalid ring in and out of focus, against the page and against its own resting ring. A made-up brand with a pale hover color holds the case where
the button keeps its rest fill, which no committed brand needs any more. `UNPROBED INVALID RING` names a pinned class nothing draws.

**Left as they are, and filed:** a Badge or a Bubble that is a link fades the same way when hovered (#6755). A focused scroll area that holds an invalid field keeps a 50% ring (#6756).
