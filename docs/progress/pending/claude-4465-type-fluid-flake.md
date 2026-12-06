## (2026-12-06) — A stalled page in the browser suites says what the kernel saw each browser process doing (#4465)

The Type-path stall (#4465, #4342) is still not fixed, because its cause is still not found. This makes the next CI hit
say which of three causes it is.

### What it cost, 2026-11-15 to 2026-12-06

Read from the logs of every failed or re-run chrome and studio job in that window (merge_group, pull_request and push).

- **#2183 `type-fluid`:** 19 failed `chrome (3)` jobs: 2 in the merge queue, 12 on PRs, 5 on `main`. About 310 minutes of
  failed jobs, plus about 160 minutes for the two merge-queue runs, both of #4367 on 2026-11-21. The first of those
  re-queued #4360, #4263 and #3979 too. 16 were on the web host and 3 on the figma host, so it is not web-only.
- **The same stall on other arms:** 57 more jobs, each with "renders no frame" or a 600 s watchdog on a frame wait.
  On the Type page: QA-B9 (12), §43 (8), #3117's italic chips (8), #2192 (3), section 20 (2) and S6.3 (1). Elsewhere:
  smoke's previewMode and S4c/S4d pickers (16, #2629), and 7 single hits (S7 twice, #2990 twice, 18-s4f, S5.2, #2167).
  So 53 of the 76 are on the Type page.
- **Not this family:** #2909's Minimize arm (10), #3700's fit check (8), and 4 Chromium install failures.

### What is known now, and what changed

The stall lands at the same arm each time, at whatever minute of the shard that arm runs (from 2 to 17 minutes in).
It is not something that builds up over a long run. It is all or nothing: healthy CI runs have no slow call near the
bound (the slowest is 6 s, a deliberate wait), and a stalled page draws no frame for more than 60 s.

CI's reading has been the same each time: the main thread runs no script, the debugger cannot pause it, so it is not
running JavaScript. **A main thread blocked in a synchronous wait on another process reads exactly that.** It was
measured here with a synchronous request whose reply a route holds. So the CI reading cannot tell a thread spinning in
native code (style, layout, paint, GC) from one asleep waiting on the compositor, the GPU process or the browser, or
from one in disk wait.

The kernel can tell them apart. `nativeReading` (`apps/studio/test-bounded.mjs`) reads `/proc` twice, a second apart,
for every browser process under the suite. For each process it gives the main thread's state, what it sleeps in, the
CPU it used in that second, its busiest other thread and any thread in disk wait. Then it gives the host's load,
pressure and free memory. `stallStack` puts this after the debugger's reading. So every stall on a page `watchStalls`
watches now ends with it: #2183's catch, section 21's `within`s, every bounded evaluate, click and scroll on such a
page, and smoke's stalled inputs. It needs no debugger, symbols, `sudo` or extra package.

### Ruled out here

- **A different browser off CI.** This container's `/opt/pw-browsers` wrapper adds flags (it drops
  `--disable-dev-shm-usage` and adds `SendGPUChannelEarly`), but only for revision 1243. The suites launch Playwright's
  revision 1234 (151.0.7922.34), the same unwrapped binary and flags as CI. So earlier local runs were like-for-like.
- **Heavy CPU contention.** A full shard 3 ran here while another session ran all three shards on the same 4 cores
  (load median 6.9, 90th percentile 13.9, CPU pressure about 90%). It took 34 minutes, against CI's 15, and drew no
  stall: every assertion of the suite's own passed.
- **Growth over a long shard.** See above: the stall's minute follows its arm, not the clock.

### Self-checks (section 21, registered as #4465)

- The JavaScript-loop page #4342 plants also reads from the kernel: its renderer's main thread running, using CPU.
- A new page holds a synchronous request while a worker of its own spins. It reads as CI's stall word for word. The
  kernel says the main thread is asleep, using no CPU, with no renderer's main thread running, and names the spinning
  `DedicatedWorker` as that renderer's busiest thread. The hold is released (the route aborted, the worker ended)
  before the context closes.
- **Disk wait is untested.** A thread in disk wait can't be planted without root or a hung filesystem, so nothing
  exercises that list.

The reading is hardened for the disk-wait case it exists to name: at stall time it reads only `stat`, `comm`, `wchan`
and `task/`, which take no lock of the target's. A process's kind comes from its `cmdline`, which takes the target's
mmap lock and could block behind a page fault, so it is read once while the page still answers. It lists at most 12
processes (any with a thread in disk wait first, then the busiest) and counts the rest.

**Next, when it fails on CI:** read the `the kernel, over 1s:` part of the line.
- A renderer's main thread "running +900ms" is native work there, and a trace of that page is the next step.
- **A wait is found by elimination:** no renderer's main thread running and no thread in disk wait. Don't look for "the"
  stalled renderer: every idle renderer also reads "asleep in futex… +0ms", and nothing ties a renderer pid to the
  stalled page. The `busiest` threads (in the renderers, the gpu, browser and network processes) say who is working
  while it waits.
- "in disk wait" is I/O, and the host's io pressure says how much.
