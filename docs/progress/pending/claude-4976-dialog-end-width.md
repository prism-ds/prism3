## (2026-12-06) — Dialog's end panel states its cap and its phone story in prose (#4976)

The navigation pilot found the end-placed Dialog too wide for a phone drawer and fell back to full screen. The
investigation on #4976 found no defect: the code contract already capped an end panel at `100vw − 48px` and told
a product to prefer full or bottom below 768px, and the pilot followed that. The gap was prose. The `size` prop
said "an end panel is 480px wide" with no cap, the cap lived only in the 1.4.10 Reflow line, and nothing told a
designer what to do on a small frame, where a design file has no viewport unit. The owner chose A (2026-12-06):
no API change.

### The change

- **Prop text.** `size` and `placement` both say an end panel is 480px wide and at most the viewport width less
  48px, in `.ai.json` and the docs page.
- **Usage.** "Below 768px, prefer full for a form and bottom for a short list" (was "switch it to"), then the
  design-file line: resize an end panel on a small frame to the frame width less 48px, for example 327px on a 375px
  frame. The Figma mechanic behind it (no viewport unit; a `maxWidth` would cap only an instance that fills a wider
  auto-layout frame) is a maintainer `notes.projection` entry, so no tool is named in shipped prose.
- **Owner numbers.** The 48px gutter and the 768px width are confirmed: the def header and `notes.contested` no
  longer hold them for the visual QA on #2877. The end member's 480 × 800 build size stays held there.
- **Gate.** `test.ts` `#4976 end cap/size`, `end cap/placement`, `end guideline` and `end design file` read the
  committed `out/components/dialog.md` and `components.ai.json` from disk against sentences typed in the test.

No variant, property, token or executor change: Dialog keeps 16 variants, and the plugin's paste unit carries no
prop text or usage. The start-edge navigation drawer (Q488) is left for the navigation drawer work.
