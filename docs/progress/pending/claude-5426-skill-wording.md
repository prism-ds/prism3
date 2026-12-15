## (2026-12-15) — Two skill wording fixes from the #4617 rerun (#5426)

**What changed.** The two wording fixes the owner approved on 2026-12-15 (#4617), word for word from #5422's "Gaps in the shipped wording":
- `skills/prism3-build-ui/SKILL.md`: "The message below stays 11px at every size." now reads "The message below stays `type.caption.md.default` at every size (11px in the house brand)." `field-message` binds `type.caption.md.default`, which is 11px in three of the four brands and 10px in `ref-legacy`, so the old line held only for some brands.
- `skills/prism3-build-screens/SKILL.md` step 2.3: after the "For any other brand …" sentence, a new sentence covers a brand with no brief, where neither `cli.ts --css` nor `export_theme` can run. It says to build the token CSS with stock Style Dictionary over the brand's token files, one `[data-theme="<mode>"]` block per mode, and to list that build under Invented. #4636 tracks an export that makes the step unnecessary.

The build-ui paragraph is rewrapped to the file's width, with no other word changed. No engine, plugin or Studio code moves.
