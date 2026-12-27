## (2026-12-27) — A link's resting state is named `rest` (#4165)

**What changed.** `color.text.link.default`, `color.icon.link.default` and their two inverse twins are `….link.rest` in every output (owner decision, 2026-12-27). Values don't move. It replaces the held PR #4344, whose branch was too far behind to merge, and takes nothing else from the #1421 batch.

**Why / what a diff cannot show.** #4344 also read an override saved under the old name as the new one, inside `brandTheme`. That was an alias, so it isn't here. A saved brand is repaired once, as it opens, in `stored-brand.ts`; a brand someone brings in is refused on the old name. Without the repair, a link color someone had picked would have gone at the next update without a word. The repair says nothing to the designer, and that found a gap: the panel took a repaired brand only when there was a line to show. It takes every repaired brand now.

**The trap.** The contract's record renames the four `color/*` variables and doesn't reach the hidden `brand/<appearance>/…` twins of a two-brand file. Those need their own rule, `link-rest-brand-twins-4165`. Any later rename of a color a second brand feeds will need one too.

**For whoever re-verifies.** The reference brand's frozen Figma export keeps `link/default`. The export isn't edited, and `REF_LEGACY_KNOWN_RENAMES` in `test.ts` states the rename, so its value is still checked. `reference/` holds that brand's own names and doesn't move. The pinned agent runs, the redesign concepts and older progress entries keep the old name, as history.
