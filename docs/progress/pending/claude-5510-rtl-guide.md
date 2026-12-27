## (2026-12-27) — A guide for right-to-left pages (#5510, PR 9)

**What changed.** The guides gain "Design right-to-left pages": what a brand gets, how to turn it on, what is drawn and
what isn't, how to use the sets in a file, and what code does by itself. Theme a brand's paragraph on `rtlComponents` moves
there, and that guide links to it. The words are DRAFT for the owner.

**What a diff cannot show.**

- **The steps go through `design.md`** because Studio has no control for the component list yet (Languages 11b). The PR
  that adds one rewrites steps 2 to 4 of "Turn it on".
- **`lang` and `dir` are two switches.** Neither implies the other, and the guide says so, because Arabic type alone looks
  like right-to-left support until the layout is checked.
- **The shadcn/ui and Tailwind themes hold no Arabic.** Checked by making both for one brand with Arabic on and off: the
  files are the same length and name no language.
- **The right-to-left mark is Figma behavior, not ours.** It comes from the live test of 2026-12-21 on #5510, so no source line
  can be cited for it. Figma's own text direction menu wasn't tested, so the guide doesn't mention it.
