## (2026-12-27) — The tertiary text color is gone, and the tertiary icon stays (#6693)

**What changed.** `text.tertiary` and `inverse.text.tertiary` leave every output (owner decision Q-VB4 C, which replaces the text half of Q-TC4 A). `icon.tertiary` and its twin stay, value for value. Two guaranteed names go, so the token contract change is breaking.

**Why / what a diff cannot show.** The color reached 3:1, enough for large text only, and at 4.5:1 it would have been secondary again. One place did set text in it: Studio's own "On Light surface" headings, 9.5px at 3.65 to 3.95:1. With the role gone they would have vanished without an error, because Studio paints a missing role as `transparent`. They and the Motion preview's label bar take `text.secondary`. That was the orchestrator's small call for now, and the owner is told.

**The trap.** An override on `text.tertiary` also colored `icon.tertiary`, and the carry never asked whether the text role exists. Left alone, a color saved on the old name would have gone on coloring the icon with no row to show it or clear it. `withIconTwins` now carries only from a role the brand has. The tertiary icon follows no text, so Studio's row for it edits while icons are paired, and pairing again leaves its color alone.

**For whoever re-verifies.** Four old `DEPRECATIONS` entries pointed at the two names and go with them, because the gate refuses a target that no longer exists. The reference brand's frozen Figma export still holds `color/text/tertiary`: the export isn't edited, and `REF_LEGACY_REMOVED` in `test.ts` states the removal.
