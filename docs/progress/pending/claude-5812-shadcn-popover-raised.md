## (2026-12-22) — shadcn's popover uses the raised surface (#5812)

**What changed.** Owner decision A on #5812, replacing Q2997.2 A: `popover` in `projections/shadcn.ts`, which the Tailwind
theme shares, maps to `color.foreground.raised`. One light value moves per emitted theme file; no dark line moves.
`lint-shadcn-contract` anchors `popover` to the Popover and Menu panel fills and `popover-foreground` to the Popover title,
and `lint-shadcn-contrast` now measures `muted-foreground`, `ring` and `input` on `popover`.

**What a diff cannot show.** The themes carry light and dark only, so high contrast was checked on the roles in each
brand's overlays: `foreground.raised` and `foreground.primary` are the same color in dark and both high contrast modes.
In dark, `destructive` and `primary` drawn as text on `popover` are under 4.5:1, before and after alike. Those two pairs
are not in the gate: adding them means accepting new known failures, which is the owner's call.
