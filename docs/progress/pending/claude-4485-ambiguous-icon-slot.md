## (2026-12-18) — Update file keeps an icon slot's instance when two components share its target's name (#4485)

**What changed.** An in-place update of a set whose icon slot names a target that two plain components share
(for example, two `icon/search` components after a glyph was duplicated) now leaves the instance already in the
slot as it is. It names the ambiguity once per member, and the line ends "the existing instance was left as it is"
(DRAFT, #4485). This is the owner's decision A on #4485. Before, `fitsHost` (`apps/plugin/src/write-components.ts`)
wanted a placeholder FRAME for any target `oneComp` could not resolve. Each member's icon instance was replaced by an
empty frame, and the slot's fill then had no vector to land on. That added a second line per member:
`leadingVisual.descendantFills -> … (no VECTOR inside this node to paint)`, the 84 lines a brand library's Update
file reported for search-field.

**The diagnosis that made it small.** The nested-instance path already handled the same ambiguity this way (#1796,
"On Update the instance is left as it is"). The swap path differed only in what `fitsHost` accepted as the existing
node. An absent target still builds a placeholder, and an ambiguous target on a fresh build still does too: with no
instance there, nothing can be kept.

**Executor revision 88, reach `[]`.** A fresh build draws the same, and so does an update in any file where each
target name is held once, which covers every world `reach-draw.ts` measures. A file that already took the old path
holds a frame, which `fitsHost` still keeps, so marking a set due would re-apply it for nothing.

**Test.** `test-update-apply.ts`, section `ambiguous icon` (#4485): search-field is built, a second `icon/search` is
added to the page, then the set is updated in place. The test reads the shim's nodes directly, not the executor's
record. On main it fails `ambiguous icon/kept` (0 of 84 kept; each is a FRAME), `/fills` (84 lines) and `/named`
(the placeholder suffix).
