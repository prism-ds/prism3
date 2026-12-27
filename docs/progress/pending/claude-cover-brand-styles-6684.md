## (2026-12-27) — The cover and "About this library" take the brand's text styles (#6684)

**What changed.** The cover's name is in the display style nearest 128 px, the subtitle in the title style nearest 40 px and the version in the body style nearest 28 px. "About this library" takes the nearest title and body styles. Without a style a text takes its group's font by the variables, then Inter (`apps/plugin/src/brand-type.ts`). A name that doesn't fit steps down the brand's display sizes.

**The cause of the Inter.** It was not the first run's order. The cover asked for one variable by name, `core/font/style/display/strong`, and the default brand's only display weight is `max`. The lookup found nothing, so the name stayed in Inter on every run, and no miss was named because a missing variable read the same as "no theme yet". The tests' brand had a `strong`, so they passed. The subtitle was in Inter for another reason: it asked for the body font, which is Inter in the default brand. The tests now read the styles and variables from each example brand's own plan.

**What a diff can't show.**
- Figma gives a layer a text style only through a call that waits, and the cover must be whole at every wait (#5815). So the texts are drawn in their styles' values and recorded by those, then given the styles. Closed in between, the cover still reads as unedited and the next run finishes it.
- "About this library" does the same: closed in between, its frame reads as unedited and the next run replaces it.
- An edit made while the styles go on is somebody's (found in review). What the finished frame should read as is worked out before the first wait, and the frame is recorded only if it still reads that way. Recording whatever stood there after the waits took the edit for Prism3's own, and the next run wrote over it. A refresh also checks for an edit once its fonts are loaded, and doesn't wait again until it has recorded. A redraw of the panel reads the old frame for an edit after its fonts load too: read before, a frame edited meanwhile was removed with no copy kept.
- Both fingerprints now read a styled text by its style. Read by its values, every new theme would look like a hand edit. An underline doesn't take the style off in Figma (#1567), so the panel's print still reads it.
- A display size as far above 128 as another is below takes the larger, the order `faceStyle` already gave.
- The version goes from 28 px to 18, the largest body size any example brand has.
