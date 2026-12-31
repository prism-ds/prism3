## (2026-12-30) — The ecosystem map names today's places in the panel (#6380)

**What changed.** The `via` lines in `ecosystem.json` name the Updates drawer, Docs, Export and Color ›
Contrast, where they named Inspect, an Export menu, a checklist and a Delete button.

**Why / what a diff cannot show.** Each line was read against `docs/public/guides/features.md`, which
`lint-guide-claims` holds to the panel, and against the panel's own labels. Three lines were wrong beyond
the issue's list: a build draws usage sheets only for what Docs › Usage keeps (a new file keeps none);
`design.md` is pasted or uploaded on Start, with no import item in the
brand menu; and the brand is saved when Update file writes the
theme. `read-activity` still has no Figma lane: `lint-ecosystem`'s LANES arm refuses one for a feature
whose command has no panel message, so adding it is a gate change. No gate reads a `via` line, so these
can drift again (#6380's "cite the string" idea is not built).
