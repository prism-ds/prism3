## (2026-12-23) — One look for Docs: the seven shared parts (#4488, PR 3 of the brief, first half)

**What changed.** `docs-parts.ts` builds the seven parts of the approved drawing, each only when a run asks for it (#5826).
Nothing asks yet: the Color sheet is the next PR. PR 3 was split because the sheet also replaces the semantic color tables,
and the two together were too much to review.

**What a diff cannot show.**
- **A row costs one call for its words.** Its seven texts are component properties, so `setProperties` writes them at once,
  and its Light and Dark swatches are pinned to their modes in the component. The alternative, seven text writes and two mode
  pins per row, is what makes today's tables slow. Whether an instance takes a pinned mode from its component's layer is a
  live check.
- **A part nothing draws with costs no bytes.** A run hands over the parts it needs as imports, so the bundler drops the
  rest. With 17.7 KB left in `main.js` (it was 43 KB when the brief was measured), that matters.
- **A stage and an example can't hold a layer as instances,** because Figma refuses a new layer inside one. A sheet detaches
  its copy of these two.
- **The title's style is the display size nearest 72px,** not a tier by name: 72px is `lg` in Harbor and `md` in Aurora.
- **`docs-shim.ts` is a new host, not a third copy of an old one.** The style guide suite's host lays tables out and doesn't
  carry a component's text properties into an instance, which is all a row is. The same host draws the pictures
  (`tools/docs-sheets/`).
