## (2026-12-24) — An accented brand name keeps its letters in file names (#6210)

**What changed.** `idFromName` splits off accents before it drops what a file name can't hold, and spells out nine Latin letters that have no accent to split.

**Why / what a diff cannot show.**
- The issue's fix, Unicode's NFD form, covers é, ü and å. It leaves ø, ł, ß, æ and œ, so `Øresund` would still be `resund`. Those are mapped by hand.
- Lowercasing comes first, because `İ` lowercases to an `i` and a mark, which then goes with the others.
- **A name in another script still has no letters to keep** and falls back to `brand`, as before.
- `typefaceSlug` drops accents the same way, so Söhne's token is `font.typeface.s-hne`. That is a token name, so it isn't changed here.
