## (2026-12-23) — Speed and Feel head Motion's settings; the engine names three feels (Q-MO2 A, Q-MO3 A, #5484)

**What changed.** Motion's settings open on two choices. **Speed** is the tempo, its three stops unchanged. **Feel** is new: Calm,
Balanced or Lively, one press for the curves each kind of motion follows. The sets are the engine's (`MOTION_FEELS` in
`motion-editor.ts`, with `feelOf` and `withFeel`), so Studio and the `prism3-theme` skill read one table; a test holds the skill's
words to it.

**What a diff cannot show.** A feel writes only what the engine already took: the four role curves, and for Lively `move` on
`spring.bouncy`. Whether that `move` is Lively's or the brand's own is read from its shape, one easing slot holding a set's spring
and nothing else. So a brand that typed exactly that by hand reads as Lively, which is what it is.

Curves that match no set read as Custom. Picking a feel from there keeps the mix for the session and this load of the brand
(`state/feel-input.ts`), and Custom puts it back with nothing set since undone. A brand with no mix is offered no Custom.

A role's curve can be set per mode, but `move` is brand-wide, so a feel is brand-wide: outside Light it is held, with a line
saying why. Easing per role still edits the mode in view.

**Room in the web bundle.** Feel left it 218 bytes under its ceiling, which doesn't move. So the rules in `chrome.css` whose
classes no source draws any more went: 29 classes of the old dialog, build bar, operation history and import box. A class was
counted dead only where its name appears nowhere in either surface's source. That is about 590 bytes gzip, and nothing visible.

**For the next lane.** The lever manifest still calls the tempo "Motion tempo", so search finds it by either name. The page's
label is Speed, in `ui/motion-words.ts` with the rest, DRAFT.
