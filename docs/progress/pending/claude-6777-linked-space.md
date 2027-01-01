## (2027-01-01) — Space-step slide distances are linked in Figma (#6777)

**Change.** `buildAnimationStylesPlan` gave a Figma variable only to a `distance.*` token. A `space.<step>` distance now names `<root>/space/<step>`, which the writer already knew how to bind.

**An older file.** The animation plan isn't in the emission print, so a file with the number read as up to date. A mark goes in the print only for a brand with a space-step slide (`theme-emission.ts`, as `SPREAD_KEPT`, #6923).

**Gate.** `apps/plugin/test-write-animation-styles.ts`: a toast moved to `space.400` binds `prism/space/400`, and a file without it gets 32px and a named miss. Mutation: the variable kept to `distance.*` only, and both fail by name.

**Not checked.** Real Figma binding a `space/*` variable (scope: gap) to a slide's distance.
