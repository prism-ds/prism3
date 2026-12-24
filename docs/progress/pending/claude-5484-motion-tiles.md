## (2026-12-23) — Motion opens on its presets as tiles, with a stepper on the chosen one (Q-MO1, Q-MO4, Q-MO6 A, #5484)

**What changed.** Under the tempo, Motion's settings now show the presets as tiles, grouped by what a person does: Touch, Change
in place, Arrive and leave. Each is the stage's own scene, half size, with its name, what it moves and its time. Pointing at a
tile or reaching it with the keyboard plays it once; under reduced motion it never does. Pressing one chooses it: the stage
shows and plays it, and a stepper opens under its group, shorter or longer, for arriving and leaving. The four presets no
component uses wait behind "4 more". The stage's Preset select is gone, since the tiles are that choice; it names the preset
instead. Every row that was on the page is still there, below.

**What a diff cannot show.** A tile and the stage draw with the same functions (`drawScene`, `playMovers`) from the same context
(`preview/motion-context.ts`), so a tile cannot show another curve than the stage. `test:plays-the-data` holds the tiles to the
emitted tokens as it holds the stage.

Which presets are "unused" is read from the patterns the engine resolved, not listed: a brand that points a track at `reveal`
brings its tile out.

Choosing writes nothing, so the tiles are in the frame's `STAYS_LIVE` and work in a derived mode, where the stepper is held.
A step that lands on the preset's default is written as a reset: shorter then longer leaves the brand byte for byte as it was.
At an end of the scale the button is `aria-disabled` rather than `disabled`, so a keyboard keeps its place. The stepper speaks
through one live region that no redraw replaces.

**Forced colors** (from the review of #6281). A tile's scene is the brand's, so it keeps its colors with the other specimens. Its time
bar is the chrome's, drawn in fills alone, so it takes the system's: outlined, with the time filled. The stage's own controls sit on
the brand's page, which keeps its colors, so they are set back to follow the system. Before that, a menu's caret and a switch's
knob were the system's ink on the page's white.

**For the next lane.** `.mo-toolbar .p3-mo-preset` and its `:has()` rule in `styles.css` are no longer drawn. They go at the next
`lint-live-css.mjs --accept`. Every string is in `ui/motion-words.ts` and is DRAFT.
