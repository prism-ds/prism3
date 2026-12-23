## (2026-12-22) — A bold or italic over a whole styled line keeps the panel (#4513, the panel half)

**What changed.** A usage panel or spec panel with a line someone made bold or italic is now read as edited by hand, so a redraw keeps it aside and Clean up leaves it.

**Cause.** Figma's typings say a semantic bold or italic can sit over a text style with the style kept, listed in `textStyleOverrides`. The panel's fifth print form reads a styled text as its style, so it saw no change and the redraw removed the panel.

**Not a sixth print form, on purpose.** The issue suggested one. Neither draw writes a weight or an italic over a style, so finding one is proof by itself, whatever form the print is in. That covers panels already in files. With a new form, an older print would still have matched, and the re-record (#4097) would have saved the person's bold as Prism3's own. A link's own overrides are the draw's and are not read.

**An inherited bold is not one (review of #5925).** A bold in List item's component, or in `_Doc-block`'s own text, shows on every panel, a fresh one included, so counting it left a copy at every redraw. Each bold or italic is now read against the same layer in the block's main component, found by Figma's instance layer ids (`I<instance>;<nested>;<layer>`). Only a kind that layer lacks is a person's, so an italic set over an inherited bold still counts.

**Trap for tests.** A panel with the oldest record (no form) always reads as edited for Buttons, whose captions that check doesn't know. A bold test there passes with the check removed, so those cases use Tag.

**Left open.** The same gap in the component members' record (`member-baseline.ts`) needs the executor's record to change, so it stays on #4513. Whether Cmd+B over a whole line keeps the style in Figma is still unmeasured. If it drops the style, the fifth form already sees the edit. Also open: a person's bold on a line whose component is already bold (nothing looks different), and a person taking an inherited bold off.
