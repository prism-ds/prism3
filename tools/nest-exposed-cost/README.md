# `tools/nest-exposed-cost/`

Moved from `tools/CLAUDE.md` (#5397), which now only indexes the tools.

Measures what a `nest-exposed` nested part would cost the parent that exposes it (#681) — panel rows
against Figma's ceilings, and payload bytes through the real chunk packer. **No gate sibling, on
purpose:** nobody has decided what the ceiling ought to be, so there is no answer yet to assert.

Read its header before quoting a number from it. **#761 read its own byte figure wrong, and a
reviewer caught it:** worst-chunk fullness is near-budget *by construction* (`pack` fills until the
next variant will not fit), and chunk overflow is absorbed by adding chunks — so "4 bytes of
headroom" was an artifact of the packing algorithm, not a cliff about to be hit. The ceiling that
means something is the **indivisible unit** — shell + largest single variant, since no re-packing can
split one variant across two calls — which sits at 49% of budget on the largest real set. The
generalizable trap, worth carrying past this one tool: an instrument found non-monotonic is
disqualified for *every* reading taken from it, not just the one that prompted the check.
