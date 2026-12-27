---
engine: patch
---
**Corrections to other notes in this release.** Some notes describe a step that a later change in the same release replaced. As this release ships:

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
