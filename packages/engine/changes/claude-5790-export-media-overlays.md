---
engine: minor
---
`export_theme` and Studio's **Design tokens** download now write the overlays a media query applies: `<brand>.reduced-motion.media.tokens.json`, `<brand>.mobile.media.tokens.json`, and a `<brand>.mobile.<mode>.media.tokens.json` for a mode whose phone sizes differ (#5790). Before, only the CLI wrote them, so a build from either set got desktop headings on a phone and full-length motion for a reader who asked for less. Every route now gives the same files. The files the CLI writes haven't changed. Exporting again to the same folder, `export_theme` removes a mode's phone-size file that an earlier export wrote and that no longer applies, as the CLI does, and lists it in `removed`.
