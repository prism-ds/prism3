## (2026-12-22) — A spec draw Figma refuses partway leaves nothing behind (#5821)

**What changed.** `drawSpecPanel` lists every layer it makes, and a refused write before the spec is finished removes them all. The error still reaches the run, which names it as before.

**Why the old guard missed it.** Figma puts each new layer on the current page until it is moved. The panel was built there and moved beside its set near the end, and only the writes after the move were guarded. Loose layers were a second way out: every redline label is made before the frame it goes in, so removing the panel alone would still have left text on the page.

**Order.** The new spec is tagged before the one it replaces is removed, so a refusal at the tag leaves the set the spec it had.

**Not covered.** Closing the plugin during a draw still leaves the unfinished frame: no code runs after it to take it back.
