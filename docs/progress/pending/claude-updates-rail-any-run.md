## (2026-12-22) — The narrow run rail shows for any run while the drawer is closed (#5823)

**What changed.** While the Updates drawer is closed, the narrow rail shows whichever write is out: Update file's run, an agent's, or a person's other write (Draw specs, a removal in Clean up, a build or style guide run again). It appears by itself once a run has gone one second, without moving focus, and goes when the run ends. Closing the drawer during a run, however it is closed, leaves the rail at once. The full drawer still never opens by itself, and the minimized strip is unchanged.

**Decisions this replaces.** Approved by the owner on 2026-12-22. #5823 replaces #4992 S3's and #5198 slice 1's rule that only the drawer's sidebar control brings the rail, and #4992 S5's that an agent's run moves the button alone. #5190 stands: the read after open takes the rail only from the sidebar control.

**What a diff cannot show.** An agent's Update file and Apply theme already streamed their counts (#4656), but the panel dropped them: `write-adapter.ts` knew a build's phases and a style guide's only, so their bar never filled. The set an update is on travels beside the reading (`item`), never in it, so the agent's own envelope is unchanged. Capture baseline and Adopt post to the panel directly (#3189), so theirs is read from the strip.

**Commands that send no progress.** `file-setup`, a confirmed `prune`, `panels-clean`, `draw-specs`, `updates-off`, `set-properties`, `swap-instances` and `restyle-text`. The rail shows a ring's track, the operation and a clock. A person's Draw specs and Clean up send none either.

**A trap.** A run's clock is kept in `main.ts`, not in the drawer, so a drawer drawn again mid-run says how long the run has really gone. The agent link cannot switch on before the panel has said it is ready, so an agent's start always reaches it.

**Two things CI caught.** The rail takes 60 of the page's width, so in a window 621 to 680 wide the page fell under `NARROW_MAX` and turned to the narrow layout each time the rail came by itself. The frame now picks its layout up to the window's edge, the rail not counted. And a close handed the rail no record of the row the drawer had announced, so it was said twice.

Screenshots, before and after, light, dark and at 380 px: `docs/superpowers/notes/5823-rail-any-run/`.
