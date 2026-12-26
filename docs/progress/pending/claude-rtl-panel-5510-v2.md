## (2026-12-26) — The panel lists a brand's right-to-left sets, and its Queue adds and updates them (#5510 PR 7b)

**What changed.** For a brand with `rtlComponents`, Components lists "Text field (right to left)" and the rest beside their
components, and the Queue adds and updates them. A brand that lists none has the same list as before, the same array.

**The list is generated, not computed.** The panel stopped projecting components when it opens (#6130), so the twelve sets a
brand may list are written out by `gen-component-catalog.ts`, in a file only the plugin reads. A brand gets the ones it lists
and what they nest (`withRtl`). The web's bundle doesn't grow.

**A set that waits for Theme says so** (owner decision Q-RC11 A). The plugin says whether the file has the script mode; the row
is out of the update, unticked and held, while Theme is, and joins it the moment Theme does.

**One taken off the list is in no catalog of the brand's,** so the Queue names it from the generated list, under Updates off,
with a line that says why (L8 A). It has no "Turn updates back on": listing it again does that. The line is DRAFT.

**A right-to-left set has no picture in its details.** The pictures (#6586) and the states (#6598) read the component registry,
which holds none of these sets, so asking for one threw. The plugin's drawer now answers "none", and the panel says so in the
line it already had. Drawing one needs more than the mirrored plan: the panel draws no Arabic type, and these sets are measured
in it, so a picture today would show the wrong height.

**Each set is listed after the one it is made from.** The list sorted by code name, where a space comes before a letter, so
"Text field (right to left)" stood above `TextField`, and Checkbox and Radio would have opened on a set with no picture.

**Brought to `main` by content.** Part 1 was squashed, so this is a new branch holding part 2's own difference. Two things
had moved under it: `hasMode` is `hasScriptMode` now, and the skills' text is split into files.
