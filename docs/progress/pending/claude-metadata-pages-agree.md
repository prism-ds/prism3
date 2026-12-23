## (2026-12-23) — A tint says what is behind it, a surface which text it takes, and a component page whose names it shows (#6001, #6002, #6003)

Three findings of review 13 on #5976, each a place where the agent metadata or a component page was silent and a trial
agent had to guess.

### The change

- **#6001.** The five `foreground.<status>-subtle` roles are the solid fill at 20% in a standard dark mode (#5792), so
  their contrast depends on what is behind them. The engine has always held them over four surfaces
  (`QUIET_STATUS_GROUNDS`), and no sentence said which. The requirement now names the four from both ends of the pair.
  `avoid_when` adds the surfaces where the text really falls short, grouped by mode: the house brand's own tint also fails
  over `background.tertiary` and `foreground.secondary`, but only in its first brand's dark. One example brand's brand
  tint falls short nowhere, so its sentence stops at "only".
- **#6002.** `carries` was called the inverse of `sits_on`, and 488 to 581 entries per brand said otherwise. It is the
  main inks. The schema and the note now say so, every carried ink lists its surface back, and inks are measured on
  `foreground.raised`, the dialog panel, for the first time. All of them clear it in all five brands.
- **#6003.** The component pages are drawn once, at the default settings. 16 of them name a token some example brand
  doesn't emit. Each Specs section opens by saying so and where a brand's own names are.

### Why these shapes

- **`composited_over` takes a list**, and the sidecar's format moves to 0.11. Four entries per pair would have kept the
  format and repeated one sentence four times on 20 roles.
- **The inverse band's inks aren't measured on `foreground.raised`.** It has no inverse twin: a dialog opened from a dark
  band is still the page's.
- **`carries` stays short.** Whether it should grow to the full list is a format question, asked on #6002.

### For whoever re-verifies

- `#6001 falls short` compares the sentence with ratios it works out itself, surface by surface and mode by mode, so a
  brand whose palette moves changes both or fails.
- The wording is DRAFT, from the review's own drafts.
- #6022 rewrites the neighboring schema lines (`sits_on`, `carries`, `composited_over`). Whichever lands second keeps this
  change's `carries` sentence and its list form of `composited_over`, and #6022's words for the rest.
