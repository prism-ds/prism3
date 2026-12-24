## (2026-12-23) — Dialog, Steps and Code input keep everything on a small screen (#6035, #6036, #6031)

**What changed.** The owner's answers to three of the accessibility review's picture questions (#5976) are on the component pages. Dialog: in a window 480px tall or less the whole panel scrolls, header and footer included. Steps: where the row does not fit, the vertical list replaces it; this replaces the one-line form decided on #3055 (item 6). Code input: with width `auto`, cells shrink to 32px where the row does not fit. In a design file the cells keep their size, so a designer sets the field, its cell row and each cell to fill. The wording is DRAFT.

**Why / what a diff cannot show.** Each rule was built in Chromium from its words alone. At 320×200 (1280×800 at 400% zoom) the old Dialog's body was 0px high and no field could be seen; now every field shows as Tab reaches it. The first wording for Code input was wrong: a flex basis in a row that hugs its cells draws them all at 32px on a wide page too, so the note gives each cell a real width instead.

**The other two word choices were already written.** Brand color (#6039) and the contrast theme look (#6038) are in #6096 and #6094, and Avatar presence (#6037) is in #6095, all as the owner chose.

**Left alone on purpose.** Steps' and Dialog's private `codeOnly` notes still describe the old layout, with a comment beside each. That text is in each set's plan digest, so correcting it would mark every built copy out of date with nothing drawn changed.
