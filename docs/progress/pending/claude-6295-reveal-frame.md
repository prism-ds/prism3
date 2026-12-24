## (2026-12-24) — One tap of an arrow key on a slider is written in the edit again, and section 15 stops failing now and then (#6295)

**What changed.** The first press of an arrow key on a slider is written at once. Only its repeats, while the key is held, wait for
their frame.

**The race.** #6261 made `perFrame` ignore `change` while a stepping key is down, so a held key keeps up (#6131). That caught a single
tap too: its value waited for the next frame or for the key to come up, whichever was first. On an idle machine the key came up first
and the reveal ran in the edit. On a busy one a frame got in between, and the reveal ran on that frame's task. Section 15's check that
the reduced-motion jump is made in the edit (#4235) read the difference correctly, and dropped #6277 from the merge queue three hours
after #6261 landed. The log was right, so neither it nor the assertion changed.

**The fix.** `keydown` sets the hold from `event.repeat`, not from the key being down. A tap costs one rebuild, as before. A held key
still stores at most twice, which section 46 holds.

**Measured.** Section 15, 8 copies at a time with 4 CPU burners on 4 cores: 10 of 40 runs failed with CI's line before, 0 of 40 after.
A new arm in section 15 draws two frames before the key comes up, so the race happens on every run instead of one in four: with the
old rule it fails 8 of 8 with no load at all.
