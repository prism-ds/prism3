## (2026-12-26) — The panel lists a brand's right-to-left sets, and its Queue adds and updates them (#5510 PR 7b)

**What changed.** For a brand with `rtlComponents`, Components lists "Text field (right to left)" and the rest beside their
components, and the Queue adds and updates them. A brand that lists none has the same list as before, the same array.

**The list is generated, not computed.** The panel stopped projecting components when it opens (#6130), so the twelve sets a
brand may list are written out by `gen-component-catalog.ts`, in a file only the plugin reads. A brand gets the ones it lists
and what they nest (`withRtl`). The web's bundle doesn't grow.

**A set that waits for Theme says so** (owner decision Q-RC11 A). The row is out of the update, unticked and held, while Theme
is, and joins it the moment Theme does.

**With Theme out there are two brands** (review of #6604). The panel lists what the brand on screen asks for, but the file is
measured against its saved brand, and a build reads that one. So a set listed but not yet saved was ticked, and its build failed
with "unknown def". The answer now carries the right-to-left sets of the brand it was measured against (`rtlSets`), and says the
file has no Arabic type whenever a set is queued or in the file, not only when the saved brand lists one. A queued set waits
unless the file has both. Its second line, for a file that has the type, is DRAFT (Q-RC16).

**One a brand doesn't list is named under Updates off,** with a line that says why (L8 A) and no "Turn updates back on".
`offRowsOf` compares the file with both brands, so one just taken off the list is still named while Theme is out, and one just
put back says it waits. That last case used to show twice, each time as "Not in this brand's list any more". Its parts showed
too, by their code names. The first line is DRAFT (Q-RC14).

**Every case.** Each was asked of the real `main.ts` and drawn by the panel's own rules (`test-rtl-main.ts` K). "Type" is the
file's Arabic type. *Gone* is "Not in this brand's right-to-left list any more, so it isn't updated.", *type* "Waits for Theme:
this file has no Arabic type yet." and *list* "Waits for Theme: this file's brand doesn't list it yet."

| Saved brand lists it | Loaded brand lists it | Type | Queued, Theme out | Queued, Theme in | In the file, Theme out | In the file, Theme in |
|---|---|---|---|---|---|---|
| no | no | no | not listed | not listed | off: gone | off: gone |
| no | no | yes | not listed | not listed | off: gone | off: gone |
| no | yes | no | waits: type | added | off: type | up to date |
| no | yes | yes | waits: list | added | off: list | up to date |
| yes | no | no | not listed | not listed | off: gone | off: gone |
| yes | no | yes | not listed | not listed | off: gone | off: gone |
| yes | yes | no | waits: type | added | up to date | up to date |
| yes | yes | yes | added | added | up to date | up to date |

A set that waits or is off isn't built or updated. For each queued set the loaded brand lists, the test also builds it with Theme
out: the build works only where the row says it is added. "Up to date" is a set with nothing due. One that is due updates, and
in a file with no Arabic type it waits with the *type* line (`test-rtl-main.ts` H). One queued and "not listed" stays in the
file's queue, and shows again if the brand lists it again.

**A right-to-left set has no picture in its details.** The pictures (#6586) and the states (#6598) read the component registry,
which holds none of these sets, so asking for one threw. The plugin's drawer now answers "none", and the panel says so in the
line it already had. Drawing one needs more than the mirrored plan: the panel draws no Arabic type, and these sets are measured
in it, so a picture today would show the wrong height.

**Each set is listed after the one it is made from.** The list sorted by code name, where a space comes before a letter, so
"Text field (right to left)" stood above `TextField`, and Checkbox and Radio would have opened on a set with no picture.

**Brought to `main` by content.** Part 1 was squashed, so this is a new branch holding part 2's own difference. Two things
had moved under it: `hasMode` is `hasScriptMode` now, and the skills' text is split into files.
