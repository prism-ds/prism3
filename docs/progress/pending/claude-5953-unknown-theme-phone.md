## (2026-12-24) — On a phone, an unknown data-theme inside an added brand keeps that brand's type (#5953)

**What was wrong.** The token CSS's shared phone rule was on any `[data-theme]`. A widget's `data-theme="auto"` inside a
Brand B section matched it and nothing else, so it took the house brand's phone type and lost Brand B's italic.

**What changed.** In a file where a mode has phone type of its own, the shared rule names the file's themes. Any other file
keeps the old selector and the same bytes, since every block holds the same phone values there. An override written on
`[data-theme]`, as the package README says, still wins: both selectors weigh the same, and the override comes later.

**The check.** `lint-brand-css.ts` skipped every phone element under an unknown name. It reads them all now.
