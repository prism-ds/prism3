## (2026-12-28) — An older file isn't asked about when nobody changed it, and Replace it goes on with the run (#6804)

**The cause was not the suspected one.** #6804 saw Prism3 move the radio dot from 80% to 70% on opening, then stop Update file with "The file may have changed". The move plays no part. The check compares the saved brand as the file stores it, before any repair, so a file with a stamp and an old value never asks (`test-brand-moved.ts`, "a value moved on opening, with a stamp", passed before the fix). The file asked because its theme was last written before #6074, which added the stamp. **Every** such file asked, value moved or not.

**What stands in for the stamp.** The value record (`theme-record.ts`, #5198) holds each value Theme wrote and a print of each style. #6074 ruled it out as a stamp because it holds the plans, before a font's own spelling, a weight's stand-in or Figma's rounding. `older-file.ts` allows for those three, and is asked only where there is nothing better: a file with no stamp **and no word for a brand on its way**. Once a stamping version has written, a missing stamp is a write part-way and still asks.

**Compared with what was written, never with today's plans.** The first idea, comparing the file with what the engine would write now, fails on any engine update: between December 11 and today about 200 colors and 14 dark shadows moved under an unchanged brand. So a style's row is put together again from what the file holds, in today's row's shape, and its print is compared with the recorded one. Equal prints mean the file holds what was written. A row whose shape has since changed can't match, so it asks.

**Checked against real older versions.** Files were written with the plugin's own code from 2026-12-11, 2026-12-22 and the commit before #6074, then read with this one, with every number at float32, with a family that spells its cuts its own way and one that lacks weights. All are recognized. About 180 values and styles in each of three, changed one at a time, all ask. CI can't check out old commits, so the suite makes such a file from one brand's theme saved under another.

**What still asks, on purpose.** A file with no whole record: its theme was last written before 2026-12-11, or by a run that missed something. A value, a style or a mode that somebody changed. A file a stamping version wrote and then an older one, or an agent's scripts, wrote over. A version restored while Prism3 is open.

**What it can't see.** The record holds what a link resolves to, not the link. A variable pointed at another one of the same value reads as unchanged.

**Leftovers aren't somebody's.** A variable, style or mode of Prism3's own that the record doesn't name was left by an earlier Theme (a renamed token, a brand taken out). Theme doesn't write it, so it doesn't ask, unless today's engine writes that name.

**Replace goes on.** The refusal ends the run, as any failed step does. The panel keeps the run as it was before Theme (`runAsked`), and **Replace it** takes it up there, with earlier steps' results kept. It is a new run to undo and to time, since the question stood between. Cancel and Load drop it. A Theme written later on a collision's choice also clears "The last update stopped at Theme: not applied".
