## (2026-12-23) — Figma weight names, half pixels and Spinner's default say what the tokens say (#6105, #6107, #6108)

**What changed.** `fontStyleName` takes the nearest named weight, a tie the heavier, and `brandTheme` notes each weight it moves. `pxOf` keeps a half pixel. The Specs projection takes its default configuration from each prop's default.

**Why / what a diff cannot show.**
- **A variable font binds the nearest named cut, not the number.** That's the smaller step the issue recommends. A Text Style has one weight control, and Prism3 binds it to a style name so that condensed cuts are reachable (#1485). Binding the number would undo that for one kind of font.
- A known face never reaches this: its weights already move to one it has, with their own note (#5224). A pinned face keeps the style the brand names.
- **What moved, over four example brands before and after:** Spinner's entry in the Specs file, and nothing else. At spacious density also the two rows' `paddingTop`, 1 to 1.5, and those two components' digests. `pxOf`'s other callers read whole pixels, and no committed file changes.
- `packages/tokens/check-specs.mjs` had the first-value rule written into it, so it held the bug in place. It now reads each prop's default from the export's definition, never from the projection.
- Spinner's axis still starts at `2x-small`. Figma has one component per size there and no default member.
- Not checked: the result on a real Figma canvas. The write lane matches the name against the font's real styles, as it does for every weight.
