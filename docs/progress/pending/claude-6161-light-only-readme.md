## (2026-12-24) — The README says what the shadcn/ui theme does for a brand with no Dark mode (#6161)

**What changed.** "The theme switches to dark on the `.dark` class" is false for a Light-only brand, whose theme has no dark
colors. The section now says so, and names the one weak pair: in a project that keeps shadcn/ui's own dark colors,
`text-destructive-foreground` on `bg-destructive` is 2.88:1.

**What is still the owner's.** Whether to write a dark `--destructive-foreground` for such a brand (#6161, Q6161.1). The README
says what happens today. If the answer is to write one, that paragraph changes with it.
