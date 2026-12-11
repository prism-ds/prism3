## (2026-12-06) — Update file's run shows inline on each row of the Updates drawer (#4992 S2)

The second step of arc #4992 (board B2). Update file no longer closes the drawer: the Queue becomes the list it checked out, and the run plays out on it. Each row is done, running or waiting; the running row is expanded with its own bar and words; a head counts the rows done and shows the run's clock; Stop (the run's own `lend.stop`, no new message) takes Update file's place in the foot and focus moves to it. The top bar's button is the run's compact status on every page: "Updating · 1 of 3", named "Updates, updating, 1 of 3 done".

### How a row knows its state

- **The rows are a snapshot.** Update file records the rows it checks out (`plan` in `shell/update-file.ts`), each with the step that writes it and the sets it covers, and keeps them until the run ends. The live Queue can't be used: the file's queue and its due sets move as the run writes them. A run this drawer did not start falls back to one row per step and per set the run names.
- **A step's rows** are done once the step has ended and waiting until it starts. Inside the step running: a set the update reaches reads `rowState` (Q3170.2 A's Due / Updating / Updated words); an added set is done once the build queue has its result and running while it, or a set it nests, builds; Usage panels is done once every set it covers is; any other row is its step.
- **Its own progress is only what the step counts** (`RunNow`, built in `main.ts` from words Activity and the strip already say): a set's variants as it builds, Apply Theme's seven stages, the style guides' tables. The update counts no members inside a set, so its row's bar is indeterminate. While no row is running (the update's check before its first write, the cover) the head says what the step is doing.

### Accessibility

A polite line (`update-run-live`, kept beside the drawer so a repaint doesn't replace it) names each row as it starts, only while the drawer is open: Activity still announces the run's start and end (#4219). A host reading never takes focus from the page. Stop, once pressed, is `aria-disabled`, not `disabled`, so a keyboard press doesn't drop focus; when the run ends and Stop goes, focus waits on the Queue tab while the Queue is read afresh (without a second read: the run's end already asks the file).

### The read at the run's end

The run's end asks the file with the brand the run left in it (`panelBrand(runTheme(steps))`, #3023 Q701 B), which is right for the badge. The open Queue's defaults, though, tick a due Theme (#3422 Q44 A), and with Theme ticked its due sets are measured against the panel's brand. So after a run that skipped a due Theme, the drawer asks again with the panel's brand and waits past the run's answer (`skipRead`). The ask is deferred a microtask: the drawer's repaint runs inside `endStep`, before the run's own request, and the host answers in order. Found in review; the 4992-S2 arm reproduced it on the unfixed shell (one read, the stored brand's). The skip is consumed on every repaint (`paint()`), not only where the Queue is drawn: the fix-delta review found the Queue stuck on "Checking the file…" when both answers landed while Clean up was shown. The answers carry no tag, so the skip still assumes the run's answers first; tagging them is #5083.

### Owner decisions on #5018 (2026-12-06)

- **Call 12, a failed set:** a finished added set reads its own build's result from the build queue (`RunNow.failed` / `issues`, from `lastRun` once the step has ended). Other rows are always ok once done: Set up file, Theme and Style guides never end with problems, and a failed step ends the run. A failure gets Activity's error mark in the bad ink and "Failed", a build with problems the warning mark and "With problems"; both still count as finished. A set the update reaches stays ok, because the update's failure ends the run.
- **Call 8, the button's width:** the count stays in the button, drawn in tabular digits with its width reserved for the widest it can read in the run (`data-max` drawn as a zero-height `::after` line), so the button widens once at the press and then holds. S1.4 measures the whole button again.

### Tests

New `test:chrome` section `4992-S2` (light and dark at 1280, light at 380), every expectation typed from the fixture. Suites written for the dialog's close on Update file collapse the drawer after it (`updatesClosed`) or open it only if closed (`updatesOpen`), so their flows read as before.
