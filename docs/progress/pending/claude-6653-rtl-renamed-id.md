## (2026-12-31) — An older component id in `rtlComponents` is read as today's (#6653)

**What changed.** The brand build, the right-to-left planner, the plugin and the Languages list read each listed id under
its name today, and a save or a `design.md` writes it that way. Nothing is broken today: no listed component has been
renamed, so the tests put a rename in.

**Why / what a diff cannot show.** The whole-component renames moved to `def-renames.ts`, which the ledger spreads. The
brand build is bundled into the plugin's panel, and the ledger may not be (`lint-release-bundle.ts`, LEDGER IN THE
PANEL). Add a whole-component rename there, not in `component-renames.ts`.
