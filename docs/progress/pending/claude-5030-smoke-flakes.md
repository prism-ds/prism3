## (2026-12-09) — Smoke flakes: an export reads only its own files, a stalled settle says where, activation is read a frame later (#5030)

The second PR of batch #5030, after #5215's harness changes. It covers three of the four smoke members, each with an
in-suite self-check that drives the real function and fails by name when the old behavior is put back.

**#4503, `downloadSet` keeps only its own click's files.** The old helper collected downloads by name until it held as
many as one export writes. A late file from an earlier export on the same page carries the same name, so it could fill
the count before this export's own copy arrived, and the set came back stale.
- **The key is the URL:** every Studio export file is its own anchor on a fresh object URL (`download` in `main.ts`).
  The page already recorded each anchor it clicked from the reset on; it now records the URL too, and a download counts
  only when its URL is one this click started.
- **The record is re-read while it waits,** because the component-specs export loads a chunk first and clicks its
  anchors after the click returns.
- **A refused download is named in `why`.**
- **Its limit, in the header:** an earlier export whose own anchors are still being clicked after the reset would read
  as this one's. The flake #4487 measured is a late delivery, not a late click.
- **The self-check:** a fixture page served from a local server exports twice, both through `downloadSet`. The first
  call asks for one file, so it returns on its base and leaves its overlay in flight with that overlay's anchor
  recorded: the server holds it 800ms. The second export's overlay is clicked 1500ms after its base. Each of these
  fails the check by name:
  - putting back the name-only collection: the set returns the first export's overlay (`"fx.dark.overlay.tokens.json":1`);
  - dropping the record's reset between calls: the second call takes the first's recorded overlay URL as its own.
  The review of this PR found that the reset went untested while the first export was a plain click, which installs
  no recorder.

**#2629, a stalled settle says where the page stopped.** All three CI occurrences since 2026-11-18 read the bare
"previewMode light: the page rendered no frame within 15000ms, so it is treated as dead". That line came from
`settledClick`, whose two dead paths called `closeDead` with its default words, so none of `test-bounded.mjs`'s
readings (main thread, frames, debugger stack, the kernel's thread states on Linux) ever reached it.
- **Both paths now carry `stallWhere`'s reading** (`settleDeadWhy`).
- **No second reading:** a timed-out `hooks.click` already carries `actionReading`'s on its WHY line, so that path uses
  it instead of waiting 30s more for a second one.
- **The self-check** freezes a page from `openBrand` in a named loop and gets: "the settle before its click did not
  return within 3000ms; the page rendered no frame; the main thread runs no script, so it is busy; no frame in 2s more;
  it was running JavaScript: frozenAtSettle (page):1". Put back the bare default, and it fails by name.
- **#2629 stays open:** the stall's cause is still unknown. The next occurrence will now say what the page was doing.

**#2230, the exemption's activation check is read a frame later,** in both `test:smoke` and `test:start`. The click ran
inside the probe and the snapshot was compared in the same task, so a control that changed the page a frame later read
as changing nothing and kept the contrast exemption.
- **Both probes are now async.** Each focusable off control is queued during the walk, then activated after it (so an
  activation that does change the page can't move what the walk measures), and read two frames later, as test:chrome's
  `holdsOff` does.
- **The self-check:** two planted `aria-disabled` buttons, one that stores a value a frame after its click and one that
  does nothing. Each suite must read the first as changed and the second as unchanged. Put back the same-task read, and
  both suites fail by name.

**Not changed: #3687,** the 30s click timeout on the disabled-min chip. Its log shows the click dispatched and never
acknowledged, which is #2629's no-frame stall, and `hooks.click` has carried `actionReading` on a timeout since #4679.
So the next occurrence already says whether the page stopped drawing, and where. A wait or a longer timeout would only
hide it.
