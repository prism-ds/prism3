## (2026-12-22) — A brand's right-to-left components: the `rtlComponents` setting and its sets (#5510, PR 5)

**What changed.** `rtlComponents` lists the components that also get a right-to-left Figma set, and `rtlSets` (`rtl-plan.ts`) plans them: `rtl/<component>`, the parts under `_rtl/`, 197 variants for all seven. No surface builds them yet. A brand without the setting emits the same bytes.

**Why / what a diff cannot show.**
- **The mirror data needed nothing.** #5702 had already filled the five fields the seven components lacked. `unstatedParts`, moved out of the test, now refuses a component whose data is incomplete, naming the part. Of the 25 parts left on #5657, none is in the seven.
- **The sets are not in the registry**, or they would be new components in the contract, the docs and code. They are plans with a name of their own, made on request from the definitions the caller passes in, with the brand's settings applied.
- **No size is typed.** `#5510(l)` undoes the names and the mirror on every member, for seven brands, and gets that brand's own left-to-right member back byte for byte. The size changes on #4017 therefore arrive by themselves.
- **The build order comes from the walk.** A set joins the list after what it nests, so the list can be built front to back.
- **The part decides whether an icon flips, not the icon's name.** Textarea's grip says `mirrors`, so a brand that puts its own icon there gets that icon mirrored, `_rtl/icon/<its name>`. `RTL_MIRRORED_GLYPHS` alone would have missed it.
- **Only the seven are offered.** Another component joins with a row in `RTL_CHOICES` and a name in the schema, once its mirror data is complete.
- **Slider's exception is gone.** `rtlAnatomySets` kept `filled` on Text field only when Slider nested it. `filled` is now one of the states every set keeps, so `rtlSets` replaces it.

**Traps for the next step.** `textAlignHorizontal` and `cornerEdge` are on the plans and no executor reads them. The projector lists a set's properties in layer order, so a reversed row would put Text field's trailing icon first. The owner wants the left-to-right order (Q-RC1 A), so each plan carries `propertyOrder`. `planSetProperties` has to follow it, and that is executor code, so it waits for the PR with the executor slot. Placeholder text stays in English (Q-RC2 A).
