## (2026-12-07) — Every Type-page stall carries the kernel reading: every opened page is watched, and the watchdog reads before it stops (#5064, #5066)

#5017 added `nativeReading`, which records what the kernel saw each browser process doing when a page stopped. Two
kinds of stall never reached it, and #4465's stress run (#5067) loops exactly the sections where they happen. This
change covers both. Harness only: no engine, emission or bundle change, so no change note.

### The change

- **`open()` watches every page it opens (#5064).** `apps/studio/test-chrome.mjs`'s `open` now calls `watchStalls`
  as soon as the page has loaded, before the app boots. Before, a page was watched only when its section called
  `watchStalls` itself. Of the sections the stress run loops (20, 20b, 21, 30b, 3117, 35, 43), 30b, 3117 and 43 never
  did, so a stall there got neither its location nor the reading. Every app page in the suite comes from `open`,
  so this one change covers all seven sections and every other section that uses `open`. `watch: false` is the opt-out,
  and only section 21 uses it: its #4127 self-check holds the page's frames before the section watches the page itself.
- **The section watchdog takes the reading before it stops the run (#5066).** When `enter`'s 600 s timer fires, it
  calls `kernelReading` (new in `apps/studio/test-bounded.mjs`: `nativeReading` without a page, which it never
  needed), then prints the reading at the end of its own `✗ section … no progress` line and exits. On #4465's record,
  22 of the 53 Type-page hits ended on that line with no reading. The reading is bounded at 5 s
  (`WATCHDOG_READ_MS`): a reading that doesn't come back is reported as such, and the run still stops. The reading
  stays on the one line, which is where the stress run's `summary` parser and its `hits/` copy read it. A fake hit
  built from the self-check's real line filled the summary's host column.

### Held by

- **`#5064`, section 30b.** On the first case's own page, opened by `open` with no `watchStalls` of its own, a
  JavaScript loop is planted. A 3 s wait must fail saying the main thread is busy, naming the planted function, and
  showing the renderer's main thread running in the kernel reading. Mutation: 30b's `open` given `watch: false` fails
  it by name.
- **`#5064` at boot, section 30b (review).** `open` watches the page before the app boots, because a debugger turned on
  once the page is stuck never lands. A page whose boot click starts a named JavaScript loop (through `open`'s `prep`)
  must fail its 3 s wait the same way, naming that loop. Mutation: `watchStalls` moved below the `start-example` click
  fails it by name. The first `#5064` arm passed that mutation, since it stalls only after the page is watched.
- **`#5066`, section 3044.** The watchdog child now launches a browser, so there are processes to read. Its line must
  end with the reading, through to `MB free`. It still uses the existing test-only 1 s limit
  (`CHROME_SECTION_LIMIT_S`). Mutation: the watchdog's `kernelReading` dropped fails it by name.

### Left

- Pages a section makes with a raw `newPage`, or through `openFirstRun` and `openPlugin`, are still unwatched. The
  stress run loops none of these, and the reading is still taken there: the section watchdog takes it if such a page
  stalls past 600 s.
- The 5 s bound on the watchdog's reading has no self-check: a reading that hangs can't be planted without stalling
  `/proc` itself. The reading also uses synchronous `/proc` reads, which no timer can interrupt. It reads only files
  that take no lock of the target's (`stat`, `comm`, `wchan`, `task/`), as #5017's header explains.
