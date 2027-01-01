## (2026-12-31) — A switch between the sample and the full list on Color's and Type's previews (#5484)

The previews of Palettes, Surfaces & fills, Interactive, Contrast and Type have two sides: Sample, and All colors, All checks
or All sizes. A page opens on the sample until the person chooses its list, and that is remembered per page on this computer
(Q-CT10 B, Q-CT11 A, Q-CT12 A). Palettes keeps its brand and neutral ramps on both sides. Palettes and Contrast gain the
sample.

- **Two tabs where the preview's title was,** as drawn. The title stays for a screen reader. The preview body is their panel.
- **Kept the way the theme choice is:** `localStorage` on the web, and `figma.clientStorage` through the main thread
  (`set-preview-lists`, `preview-lists`) in the plugin. Never in the brand.
- **Arriving from the count of what fails** shows All checks for that visit, and isn't kept.
- **An edit never changes the side.** While the sample shows, an edit whose section is on the other side scrolls nothing.
  It isn't remembered as shown either, so editing the same setting after a switch does scroll to it (found in review).
- **A color below contrast is ringed on the sample,** dashed.
- **The browser suites start with the lists chosen** (`test-web-fonts-stub.mjs`), through what each host really keeps, so they
  go on reading the lists. A section that reads the sample opens with `samples: true`; `5484-switch` holds the default.
- **#5533's test arm is retired, with the code it held.** An edit's reveal fitted the type sample first, because the sample sat
  above the tables it scrolled to. The two are never on screen together now.
- **The sample's title is in the brand's Title style** (#7091): its weight, slant and letter spacing, at the sample's own size.
- **Surfaces & fills' list draws an added brand's own gradients** (#7070). It read the main brand's. `5484-sample` now looks at
  Brand B for its title, corner and gradients, and fails by name when any of them is undone.
- **Trap: a scroll figure in a test belongs to a side.** #6328's zoom case kept its place, but the list's rows are shorter at
  1280 than at 320, so the number fell. It now starts further down.
