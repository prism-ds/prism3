## (2026-12-22) — Shipped descriptions, help and reference files say what is true (#5680, #5609, #5674, #4425, #4949, #1121, #1973)

**What changed.** Seven places where a shipped file, or a file an agent reads, said something untrue or left something out. No token name or value moves.

**What a diff cannot show.**
- **#5680 was live in a committed brand.** The default theme's second brand uses its own weights, so both its overlays described light's weight beside their own value. The new `description` is the family entries' fix (#1729), applied to weight roles.
- **#5609 reuses the Figma variable's wording,** which already read "as intent" (#4531).
- **#5674 adds a field, `values`,** to a standalone component's entry in `figma-conventions.json`. The name is DRAFT. `variantProperties` stays present and empty, so a reader that loops over it still works.
- **#4425's test reads the directory the CLI wrote into,** so the next file added without a help line fails by name.
- **#1121 and #1973 are comments.** The first says a source mutation needs `regen` before the exporter gate can see it. The second marks a guard whose removal no test can catch.
- **#4949:** the code never checked a scope, so the README says "whatever its scope" rather than "unscoped".
