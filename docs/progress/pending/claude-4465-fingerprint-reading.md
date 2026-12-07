## (2026-12-07) — test:chrome: a stall's kernel reading classes every main thread and fingerprints its stack (#4465 PR 1)

A diagnostic, like #5017 and #5079: nothing skips, retries or re-times an arm, so #4465 and #4342 stay open. It is PR 1 of the analysis on #4465 (comment 7469288322), experiments 1 and 2.

### Why

CI's first caught stall read every browser process asleep and using no CPU. An idle browser reads the same, line for line, so that reading could not tell a main thread **blocked** in a wait nobody answers from one **idle** in its message pump that nothing reaches. The kernel can tell them apart without root, a debugger or symbols, so the reading now carries it.

### What changed

- `kernelReading` (`apps/studio/test-bounded.mjs`) adds, after its summary:
  - `main threads (build <id>):`, with each process's main thread classed by its decoded `/proc/<pid>/task/<tid>/syscall` line. The classes are `running`, `idle pump (timed futex 0x89)`, `blocked on event (untimed 0x189)`, `blocked on mutex (0x80)` or `other (<call>)`. A fingerprint label follows in brackets when the stack matches the table for that build.
  - `threads of <kind> <pid>:` for every thread: its state, wait channel, the decoded syscall (for a futex: the command, PRIVATE and CLOCK_REALTIME flags, and whether a timeout is set) and its context switches over the 1 s window. The renderer and gpu main threads, and any thread in an untimed futex wait, also get a frame-pointer stack walked from `/proc/<pid>/mem`, printed as offsets into the browser binary.
  - With a page, `a fresh CDP session on the page: alive | no answer` (experiment 2), bounded at 3 s.
- `FINGERPRINTS` is keyed by the binary's GNU build id, read from its ELF notes, and seeded with the analysis's six planted waits for CI's build (`f82c39f6…`). Another build reads "no fingerprint table" and is never labeled.
- The stress summary (`.github/scripts/stall-stress.mjs summary`) has two new columns: the renderers' main-thread class and fingerprint, the non-idle ones first, and the CDP answer.
- `stopped()` keeps up to 12,000 characters of the reading, since the thread part needs room.

### Traps

- **The `syscall` line carries the stack pointer, not the frame pointer.** libc's syscall wrappers keep no frame pointer, so the walk starts at the first word above the SP that heads a chain of four or more return addresses. This matched the analysis's gdb-checked offsets exactly for the idle pump and the sync XHR.
- **`maps` and `mem` take the target's mmap lock.** They are read off the event loop (`fs/promises`), never in a process with a thread in disk wait, and raced against 1.5 s. The synchronous reads (`syscall`, `status`, `stat`, `comm`, `wchan`) take no such lock.
- **Measured, contrary to the plan's expectation:** a fresh CDP session gets **no answer** to `Runtime.evaluate` while the page runs a JavaScript loop. The renderer runs that evaluate on the busy main thread, not by interrupt as it runs `Debugger.pause`. So "no answer" alone doesn't separate a loop from a native block. The class line does (`running`).
- The planted-XHR and idle-page self-checks require the label, so a Playwright bump to a new browser build fails them by name ("re-seed FINGERPRINTS for this build") rather than silently losing labels on CI hits.
