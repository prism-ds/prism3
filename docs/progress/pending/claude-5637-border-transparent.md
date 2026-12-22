## (2026-12-22) — The edge that holds a border's width is a named token, `border.transparent` (#5637)

**What changed.** A box that draws a border in one variant and none in another lays out a transparent border where it draws none, so its size holds (#4599). In Figma that was a literal black at 0%, which a designer reads as a stray paint. It is now `color.border.transparent` (owner option B, name decided 2026-12-22), bound on the same 2,171 members of 20 sets. Badge left the rule in #5672 and is not in this. `CONTRACT_VERSION` 18.2.0 → 18.3.0, `EXECUTOR_REVISION` 92.

**What a diff cannot show.** The plan's own `clearStroke` flag is gone: the projector paints the token as an ordinary bound stroke, so the variable preflight, the read-back, the specs and the token-usage report all see it with no case of their own, and the executor lost code rather than gaining a branch. The cost is that "paints a stroke" no longer means "draws an edge", so each test that read `paints.strokes` as an edge now reads past this one name, typed by hand.

**No inverse twin, and no override.** Transparent is the same on either ground, so a twin would be a second name for no color (`inverse-coverage.ts`). An override can only name a palette step, and every step is opaque, so one would draw a border on every filled button: it is refused by name.

**Proof.** Every member of every projected set, 5,219 of them, was built by the executor before and after, in both of the shim's layout models: positions, sizes and every paint above 0% are byte-identical. All 20 sets built by `main`'s own executor and updated in place by this one keep every id and size, and a hand-drawn edge is read as a hand edit and kept.

**Traps.** The host resets a bound paint's opacity to 1 on the first assignment (#2774), which would draw this edge solid black. The plugin already assigned a translucent paint twice; the paste twin did not, and now does for this edge. A file whose theme predates the token is blocked by Update file until Apply Theme writes the variable, as for any new variable. The live check the PR describes is the one thing the shim cannot answer: that Apply Theme leaves the edge at 0%.
