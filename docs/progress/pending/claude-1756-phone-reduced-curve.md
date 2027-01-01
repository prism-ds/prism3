## (2027-01-01) — A phone keeps its own curve under reduced motion (#1756)

Follow-up to #7186, from its review. Reduced motion takes a preset off its spring and onto its default curve. If phones have a curve
of their own for that preset, a phone has to keep that one, and neither the phone overlay nor the reduced-motion one can say it alone: each
is right at the widths, or for the people, it speaks for. So such a brand gets a third file, `<brand>.reduced-motion.mobile.media.tokens.json`,
composed last, where both queries match.

- **The name is that way round on purpose.** `<brand>.mobile.reduced-motion.media.tokens.json` is already the phone file of a theme
  called `reduced-motion`.
- **Joining the phone block last instead would not do.** In a file with a second brand, the reduced-motion rule outranks the phone's on
  specificity, so the default curve would still win there.
- **No other brand gets the file**, and one left from before is cleared, by `emitTheme` and by `export_theme`.
