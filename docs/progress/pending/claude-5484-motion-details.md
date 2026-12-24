## (2026-12-23) — Motion's depth moves under All details, and its preview is the stage (Q-MO7 A, Q-MO8 A, #5484)

**What changed.** Motion's settings are Speed, Feel and the presets. Everything else is one press away under **All details**:
each preset's duration, easing, delay and exit; easing per role; the brand's curves; the tracks of each component; and the
tables that were in the preview (Curves, Durations, Building blocks, Springs). The chosen preset's own link opens it at that
preset's row. The preview is the stage alone. The Presets traces are gone, since the tiles and the stage play the same
data on real parts. A dot under each brand curve now plays it as you drag.

**What a diff cannot show.** The settings pane has two views of one page, not two pages: nothing is routed, a visit opens on the
first view, and a search draws both, so every setting is still found from anywhere on the page. This ends Q23's pairing for
Motion, as the owner decided: the levers' sections and the preview's no longer match one to one.

The tables are the Style guide's own sections, lent to the settings in a light-pinned host as the token list is
(`domains/motion-reference.ts`), so `test:chrome` reads them as a preview's and `test:smoke` holds them to the emission.

Tracks were opened from the stage's timeline, one at a time. They now show together for the pattern in view, chosen by name
in the settings or by its chip on the stage; the timeline is text.

The dot runs on the Web Animations API, so no inline style is written. While a handle moves, its easing is changed under the same
run. It plays over `duration.longest` in the mode in view, and never under reduced motion.

Two test arms retire with the traces they read, #2857 in `test:chrome` and `test:smoke`: that each preset's trace drew its curve at
its time. What each preset plays is `test:plays-the-data`'s, on the stage and on every tile, against the emission.

**Styles.** Motion's rules that nothing draws now are gone from `styles.css`: the Presets traces', the old track editor's and the old
Preset menu's. `lint-live-css.mjs --accept` recorded it, 21 rules that no page draws, and one named removal: a timeline bar's pointer,
since a bar no longer opens anything.

**For the next lane.** `styles.css` still holds the rules only the traces, the old track panel and the stage's Preset menu drew
(`.mo-grid`, `.mo-col`, `.mo-dot`, `.mo-track*`, `.mo-tl-edit`, `.p3-mo-preset` and their kin). Nothing draws them. They go at the next
`lint-live-css.mjs --accept`, about 480 bytes gzip. Every new string is in `ui/motion-words.ts`, DRAFT.
