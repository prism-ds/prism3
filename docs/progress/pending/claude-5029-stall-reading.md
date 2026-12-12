## (2026-12-12) — A stall's reading walks the main thread to the code that ran the script, and labels the script-scroll commit wait (#4465, #5109)

**What changed.** `kernelReading` (`apps/studio/test-bounded.mjs`) walks a process's main thread `MAIN_FRAMES` (64) deep instead of 16, and its fingerprint table gains two entries for the stack every fingerprinted CI stall has read so far: "commit wait: a script scroll from a frame callback" and the 16-frame prefix "commit wait: a script scroll". The 0x189 class reads "untimed wait (0x189)", not "blocked on event", and the header says why. The `NATIVE_MS` header no longer claims the reading takes only `stat`, `comm`, `wchan` and `task/`. The bounds paragraph says the synchronous `syscall` and `status` reads sit outside the 1.5 s race (about 36 ms on CI). Section 21 holds each part.

### The diagnosis that drove it

- **Three hits, one stack.** The nightly stall-stress run caught two more stalls after the 12-08 §46 hit: 12-10 (run 48599318317, #112 link sizes, a click) and 12-11 (run 48846378031, S6.3 Type edits, a hook wait). All three renderer main threads read the same 16 frames. The stack runs `+0x41d3f06` (the V8 binding for `Element.scrollTo`), then `+0x3c099d9` (`ScrollableArea::scrollOffsetChanged`), then `+0x2f0e71f` (`LayerTreeHost::WaitForCommitCompletion`). In each, the Compositor thread kept ticking (cs +60) and no thread used CPU. Each read `[unknown stack]`, because the table's "compositor commit wait" entry has a different caller.
- **Its caller, measured.** Under gdb, in a healthy run of section 20b with four CPU burners, the binary CI runs was stopped on every scroll-offset change that reaches cc. All 93 that came through that `Element.scrollTo` binding came from a frame callback (`+0x2999da8`, FrameRequestCallback's invoke; `+0x2e60f55`, ExecuteFrameCallbacks). The studio has one script scroll in a frame callback: `easedScrollTo`'s per-frame step (`preview/follow-edit.ts`, QA-B9). Its callers were Layout, Type and the other lever pages, which fits every arm in the family.
- **The wait itself never happens in a healthy run.** A breakpoint on `WaitForCommitCompletion` was hit 0 times in sections 20b and 35, unloaded and under load. A frame callback normally runs only after the previous commit has finished. So on CI the main thread waited, inside a frame callback, on a commit-completion event that never fired. That reads as a lost or stale completion signal in Chromium's non-blocking commit, not as a slow commit. It is a hypothesis: the walk was cut at 16 frames, one frame above the script, so CI never showed the caller. With `MAIN_FRAMES` the next hit will.

### Why diagnostics and not a fix

The wait is inside Chromium, and the frame-callback scroll is an owner design (QA-B9's eased reveal on the motion tokens). Taking the glide off script scrolls, or running the suite's browser with `--disable-features=NonBlockingCommit`, is a design or test-environment call, so both are listed on #4465 as owner questions. Nothing skips, retries or re-times an arm.

### Traps for whoever re-verifies

- The offsets are this build's only (`f82c39f6…`, headless shell revision 1234). Another build reads "no fingerprint table".
- "untimed wait (0x189)" is not "blocked": an idle libuv worker reads it too. The label in brackets decides.
- The decode reads the string literals each function loads (`lea … (%rip)`), bounded at the next `push rbp; mov rbp,rsp`. Reading past the function picks up a neighbor's strings.
