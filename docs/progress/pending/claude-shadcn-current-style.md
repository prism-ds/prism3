## (2026-12-23) — The shadcn/ui and Tailwind themes work with today's shadcn style (#5988, #5989, #5990, #5991, #5992, #5876)

**Engine {{ENGINE_VERSION}}.** Both themes were built for shadcn's older `new-york-v4` style. A new project gets nova, and there
the delete button was 4.0:1, its focus ring 1.3:1, and every heading came out in the body font.

**Focus rings.** The destructive Button and Badge fade `ring-destructive`, not `ring-ring`. shadcn's `cn` drops the base
ring class for them, so the theme's rule never reached them in either style, although the README said it did in dark. The old
probe missed it because it put both classes on one element. The rule now covers them and the five forms nova added.

**The delete button** is solid in nova, as Prism3's own is (#5988 A). Its hover fill is written as a value for each mode: shadcn has no
variable for it, and a new one would be a public name.

**Text in the brand's colors.** Tailwind's `text-*` utilities read `--text-color-<name>` before `--color-<name>`. Two theme rows
therefore give `text-primary` and `text-destructive` Prism3's text roles under every variant and opacity, with no selector
list and no new class. Tailwind doesn't document that key, so `check:shadcn` compiles both classes. A list of
selectors was the first plan. It would have needed about a dozen forms per style, and a new component would have missed it.

**The checks.** `schema/shadcn-classes.json` pins the classes of `new-york-v4`, `base-nova` and `radix-nova`, written by
`shadcn-classes.ts`. `lint-shadcn-contrast` compiles them with the workspace's Tailwind instead of a retyped copy, and draws
each use of the text. The 23 text pairs in its accepted-failure list are gone. Three made-up brands (hot pink, yellow, near-black)
are measured beside the committed ones, because no committed brand shows #5992.

**Traps.**
- An unlayered `!important` loses to one in `@layer base`. An override of these rules has to be in the same layer or a more
  specific one.
- The delete button's hover fill in dark was 3.3:1 under its white label when this was written, until #6021. So the button
  keeps its rest fill wherever the hover role can't carry the label, and picks up the role's color by itself once it can.
- `dark:` in the Tailwind theme now follows `.dark`. A Tailwind page that relied on the system setting has to set the class.
