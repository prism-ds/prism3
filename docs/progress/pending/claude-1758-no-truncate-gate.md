## (2026-12-22) — A gate stops a component cutting off its own text (#1758)

**What changed.** Owner decision D3 on #1758 is held by the `#1758` arm in `packages/engine/test.ts`: no shipped def's
content model may say `truncate` or `clamp`, and no def string, generated page, `.ai.json` or maintainer record may tell
code to cut text off. The build-component skill says so. No def changed: none cuts text off since Breadcrumb's current
page wraps (#5681).

**Why / what a diff cannot show.** The arm this replaces read two words, `truncat` and `ellipsis`, in the defs only. It
already refused `overflow: 'truncate'`, because the value is itself a string it scanned, but `clamp` passed; so did "cut
off", a line limit and `text-overflow`, a sentence that claimed the full text was reachable, and a sentence where one
negation covered a second, real cut-off. Wording an emitter adds (the overflow glosses) was read by nothing.

**For whoever extends it.** The content model takes no admission, on purpose: a def that needs one is a question for the
owner. The admitted sentences all use a word for something else (a gap glyph, a clamped number, a visually hidden label,
history). `clip` counts only in a sentence that names a text, since frames clip pictures. The arm reads words, so a
component that clips on screen while its prose says it wraps still passes; that needs a rendered check (#3408).
