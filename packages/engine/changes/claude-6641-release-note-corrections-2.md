---
engine: patch
---
**Corrections to other notes in this release.** Some notes describe a step that a later change in the same release replaced or finished. As this release ships:

- The Prism3 brand's outline and text controls take the tinted wash, not Hover fill None. Its light subtle status surfaces are on step 025, not 050, and its light danger, warning and success borders are on step 450, not 500.
- The Prism3 brand's headings are DM Sans 700, upright. Instrument Serif is Brand B's heading face.
- The plugin writes no animation style for the travel of the Tabs underline, the Switch thumb or the Segmented pill. A file that already has those styles keeps them.
- A brand's Arabic type reaches the token CSS and its own Arabic token files.
- The plugin builds a brand's right-to-left sets and lists them in its panel.
- In a file with an added brand, high-contrast color roles alias the brand layer too, except a tinted wash.
- Adding `data-brand` renamed no `data-theme` name. `brand-b-light` and `brand-b-dark` still work.
- Dialog has 64 members, not 16.
- Where the Steps row does not fit, the vertical list takes its place, not one line.
- In the plugin, Clean up starts every stale style, variable and mode unticked, so Remove leaves them unless you tick them.
- A brand can pin up to three extra colors in each of its primary, neutral and brand color palettes.
- The motion distance reaches Figma, as the variable `motion/distance/nudge`.
- The plugin draws its Docs sheets with the shared Docs parts.
- Studio can add a second brand from its `design.md`, and the MCP's `theme_brand` and `export_theme` take added brands in `brands`.
- A message card is in use: a saved brand that can't be opened shows on one.
- The shadcn/ui and Tailwind themes carry each motion preset's reduced duration and exit half. The delay is still left out.
- In the MCP's tool list, an optional brand setting that has parts of its own gives only its type. `list_levers` with `describe` returns it in full.
