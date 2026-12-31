## (2026-12-31) — Start in a set-up file is the file's summary (#5484, Q-FR4 A)

**What changed.** In the plugin, where the brand on screen is the file's own, Start shows the brand, the components counted,
what waits, the last update and who made it, and the ways on; the ways to start another brand are folded. The first time a
person opens a file that already has a brand, a card points there. The file still opens on Theme. **Why / what a diff cannot
show.** "The first time" is kept per person and computer in `figma.clientStorage`, under the file's id or name: nothing is
written to the file. Somebody whose name is in the file's History is shown no card.
