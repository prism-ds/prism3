## (2026-12-11) — Start and the file-scan review screen, in Studio and the plugin (#2075 S2)

**What changed.** Start is the rail's first area on both hosts (Q-SR1 A). In the plugin, "From this Figma file" scans
the selection, or the current page when nothing is selected (#2853 Q1 A), a batch at a time and read-only
(`apps/plugin/src/panel-scan.ts`); a themed file is linked to Theme instead. On the web, "Open a scan" imports a
`prism3-file-facts` JSON (Q-SR2 A). Both lead to one review screen (`apps/studio/src/shell/start-area.ts`, its decisions
in `state/start-review.ts`): the coverage line from the report's own scope and coverage, the pinned preview, the three
sections, Why, the controls of Q-SR7 to Q-SR9, Accept all, "Use these" (the checks first, then the draft opens in
Theme) and "Export the draft". Per the owner's answers on the handoff (2026-12-11), a draft whose checks fail is
blocked however often "Use these" is pressed, and the draft's id is the scanned file's name (`figma.root.name` on the
plugin's scan, the opened scan's file name on the web, which "Save the scan" now writes), `untitled` only when there is
none. S1's review model is now on the engine's public entry. `scan-facts` ships in both
released plugins (Q-SA11 A): `lint-release-bundle.ts` now holds three markers present in every build. Every new
string is a DRAFT (Q-SR12 A).

**Why / what a diff cannot show.** Start's tile costs about 65px of rail height, so at the plugin's 420px minimum the
logo hid and below 414 More fell past the window's edge. The owner chose (2026-12-11) to fold Minimize into More too,
which gives the tile back: the logo shows at 420 and nothing is cut at 380, but the rail now folds below about 540px
tall (470 before), and the web's rail folds at 420 as well. Minimize's slot needed a fold rule that names the frame,
because the frame's own rail rule shows that slot and outranked the old one. The release UI grew about 41 KB, not the
plan's 25 KB of `main.js` (`main.js` grew 33 KB and stays under its ceiling); the two release `ui.html` ceilings move
from 2,650,000 to 2,700,000, accepted by the orchestrator as a technical call (2026-12-11). The engine solves contrast
for every pick the screen offers, so the blocked-draft arm types a failing check through `pressUse`'s seam. Three `record/late` arms of `test-agent-bridge.ts`
fail locally on main too; they are timing arms and CI is their arbiter.
