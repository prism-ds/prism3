## (2026-12-21) — figma-conventions lists standalone components as components (#5477)

`emit-figma-conventions.ts` read `d.emitAsComponents`, which no def has; the flag is
`figmaProperties.emitAsComponents`. So `icon`, `provider-logo`, `spinner` and `scrim` were listed as component
sets named by their id. They now read `components`, named `<id>/<value>`, or `scrim` for the def with no axis.
An `engine-test` arm types the four names. The `components.rule` sentence gains a no-variant clause (DRAFT).
