## (2026-12-15) — History: one row per run, and each run's receipt (#5198 slice 5)

The Updates drawer's History tab lists runs, not operations (the owner's slice plan on #5198, 2026-12-09). Each run is one 40px row, newest first, under a day label: its tile, what ran, a muted second line saying what it did, its time, its verdict word and a chevron. Every operation's runs share the list, and an agent's run keeps its Agent tag. The chevron slides to the run's receipt in the list's place. The receipt heads with brand · when it ran · engine version, for example "Prism3 · Dec 8, 4:10 PM · engine 0.240.0". Update file's receipt then draws its rows in the Queue's groups, with Held and Can't update among the results. Escape and the back control step back to the list (Q5198.6 A), and focus returns to the run's row.

### What changed

- `activity.ts` draws a flat list of entries (each finished run, plus a run going now) in place of one row per operation with its "Earlier results". It draws nothing open by itself: no failed row opens on its own.
- The run's receipt is the row's own body. While it is open, every other row, the day labels and the open row's head are hidden.
- Update file's drawer hands its receipt rows to History at the run's end (`attachRows`). The kept run waits for them for up to 2 s and is then kept with them, so a reopened file draws the same receipt.
- The kept record (`history-record.ts`) gains `brand` and `rows`, both optional when read, so a record kept before this slice still reads. `HISTORY_FORMAT` stays 1.

### Traps for whoever re-verifies this

- `.p3-op-head` sets `display: flex`, which beats the `hidden` attribute. The row's head and the day head carry explicit `[hidden]` rules.
- `.p3-upd-history .p3-op-head` wraps (Q3113.8 A). The run row sets `nowrap` so its verdict word never drops under the name; its text column wraps instead, so nothing is cut.
- Many chrome sections read History by `[data-op=…]`. With one row per run, `querySelector` finds the newest run, and `drawerState().ops` was made to keep the newest too. A receipt now opens only by its chevron, so `historyOpen(page, op)` opens it, and `updatesClosed` presses Escape until the drawer closes.
- The receipt's day labels, its "Held" word and its "Refused" verdict word were built as readings, since this lane could not read the Q5 boards on the owner's private canvas. The owner accepted them as built, with every reading Q5198.22–.37 (2026-12-15).
