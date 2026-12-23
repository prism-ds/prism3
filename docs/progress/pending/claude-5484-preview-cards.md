## (2026-12-23) — Theme's previews are one card for each group on soft gray, with the large type sample on one line (Q5484.3 A, #5484)

**What changed.** Every Theme preview drew each sample in a card, inside a gray box, inside another card, which took 200 of the
pane's 708px. The pane is now the settings panel's own gray, and each group is one card on it, under a heading in the same style
as the settings' cards. The large type sample is one line: as many words as fit at its own size, never fewer than two, and only
then drawn smaller, with the line that already says so. This replaces the gray box around each preview section (Q24).

**What a diff cannot show.** The host used to be pinned light as a whole, because its samples are the brand's. The headings now
stand on the panel, so the pin moved to each card (`groupCards`, `preview/sections/kit.ts`) and the headings read in dark.
Contrast's Sections view follows; its other two views were already one card. Palettes gains the gray and keeps its cards.
Motion keeps its frames and its white pane on purpose: its own design round has started. Components' pages keep theirs too.

The wider card had two effects. At 1280 the color cards no longer need the smaller text #5585 gave them, so the smoke suite
holds that tier at 1120 now. And Layout's breakpoint list went from three columns to four at 1366 and 1440, which squeezed its
token pills to nothing, as `main` already did at 1280 and 1600; its columns now have room for their own words.

**For the next lane.** The suites that read "every section container is the levers gray" now read what each group stands on:
the emission's token in light, and the settings panel in dark. Motion is still held to the old rule, so a change that reaches it
fails there by name.
