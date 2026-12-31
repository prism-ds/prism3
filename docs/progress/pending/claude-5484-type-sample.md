## (2026-12-31) — Type's sample shows weights, italic, links, code, phone sizes and Arabic (#5484)

Type's preview already opened on a type sample of five lines. It now goes on to an eyebrow, a code line, the five weights,
an italic, an underlined link, the sizes on a phone and, when it is on, a line of Arabic (Q-CT10 B). Italic drawn and Arabic
drawn are new to every preview.

- **One section, not a second sample above it.** The new lines are an option on `typeSampleSection`; Brand's Style guide
  doesn't take it and keeps its five.
- **Only what the brand ships is drawn:** no italic when no text type has one, no link when none has link styles.
- **The new lines have a hook of their own,** `type-sample-more`, so `test:smoke` and `3138` still hold the first five.
- **Arabic is drawn as the brand ships it.** Its size, line height and weight come from the engine's `script-type.ts`, through
  the engine's entry, which the token files and Figma read too. The first version guessed the Latin size and 1.5.
- **A type set to Italic only draws nothing upright,** and each line says when its font can't be shown.
- **The Arabic note asks for Arabic letters.** The shared check measures Latin ones, which an Arabic font may lack.
- **The Arabic letters are listed in `FACE_LACKS`,** as the sheets' samples are: they are drawn in the brand's own font.
