## (2026-12-31) — The reference files name the right-to-left sets (#6741)

**What changed.** A component that can have a right-to-left set says so in `components.ai.json` and the component-defs
export (`rightToLeft`: the set's name and what code uses), and `figma-conventions.json` names each set and explains the
`rtl/` and `_rtl/` prefixes. All of it is read from `RTL_CHOICES`, so a component that joins the list gets it.

**Why / what a diff cannot show.** A brand's Figma file can hold `rtl/text-field`, and no file an agent reads mentioned
the name. The test writes the names out rather than reading the list, so a generator that drops one fails. The two
sentences of prose are DRAFT.
