## (2026-12-21) — The Badge status dot takes the dot type's color roles (#5564)

**What changed.** The inline status dot binds `foreground.info`, `.success`, `.warning`, `.danger` and, for neutral,
`inverse.foreground.tertiary`, the roles Badge's `dot` type already fills with, in place of `icon.<tone>` and
`icon.secondary` (owner decision D6 on #5564).

**Why / what a diff cannot show.** A dot is a fill, not a glyph, so the icon family was the wrong one, and Badge
disagreed with itself. The neutral dot gets much darker; the owner approved that. No token is added. The list bullet
stays on `icon.primary` as an approved exception. The expected role per tone is a literal in `test.ts`, so both dots
moving together still fails. The status dot still clears 3:1 on all four tiers the inline style is held to
(lowest 3.20:1).
