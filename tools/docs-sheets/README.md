# docs-sheets/

**What does a Docs sheet look like, before anyone opens Figma?** (#4488)

```bash
npx tsx tools/docs-sheets/draw.ts <out dir> [brand[+arabic] …]
npx tsx tools/docs-sheets/component-sheet.ts <out dir> [component …]    # a component's specs sheet (#4365); harbor/button draws it whole, harbor/button/agents its end
npx tsx tools/docs-sheets/about.ts <out dir> [brand …]    # "About this library" on the Cover page (#4882)
npx tsx tools/docs-sheets/usage.ts <out dir> [before] [brand/component …]    # the usage sheets, or the panel they replaced (#4488)
```

It draws with the plugin's own code into a small in-memory Figma file (`apps/plugin/docs-shim.ts`) over a brand's
committed emission, writes the nodes as HTML (`html.ts`), and screenshots them in Chromium. With no brand named, it draws
Harbor (quiet, with a tinted page) and Aurora (loud, with a white one). It draws every sheet on every page, one picture each.
`aurora+arabic` turns Arabic on for that brand first, and `prism3` is a file with a second brand, as Apply Theme leaves it.

**Reading it.** Each picture shows what the plugin asked Figma for: the browser does the auto layout, and each bound
variable is painted at its value in the mode its layer is pinned to. It isn't Figma. Text wraps by the browser's own
measure, and Aurora's Clash Display, which no open source serves, is drawn in Syne.

`aurora+arabic/text-field` turns Arabic on for the usage sheets too, with the component's right-to-left set where it can have one.

For the usage sheets, the component is the engine's own plan written as layers (`apps/plugin/plan-set.ts`), so a nested
component is drawn too. A swappable icon is an outlined square, a provider's logo is left out, and no ratio is held.

**No gate.** A picture is looked at, not asserted. What can be asserted is in `apps/plugin/test-docs-parts.ts`,
`test-usage-sheet.ts`, `test-style-guide-sheets.ts` and `test-style-guide-foundations.ts`.
