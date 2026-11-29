## (2026-11-29) — A click or scroll that times out says why its element never became actionable (#4679, #4514)

### What failed, and what the logs already said
Three CI failures share one shape: smoke's italic-chip click (#4679, merge group 46172704185), test:chrome's #3117 `scrollIntoViewIfNeeded` ("waiting for element to be stable", #4514, run 46201379015) and #2183's `type-fluid` click (run 46203294331). In each the locator resolved, then Playwright's actionability wait ran out at 30 s. Two things in those logs point to the cause:
- None of them has a call-log line saying the element was *not* stable, visible or enabled. Playwright never finished a single actionability round. Its "stable" check waits on two animation frames, so on a page that draws no frame it waits until the timeout.
- #2183's case already read the page in its own catch: "the page renders no frame; the main thread runs no script, so it is busy; no frame in 30s more; the debugger could not pause it … not running JavaScript". This is #4342's frameless stall, and not a covered, moving or disabled control.

So these are not three flakes, and not animations that never settle. They are #4342's stall, met at a click or a scroll instead of at an evaluate. #4647/#4659 bounded evaluates, input and CDP, but a Locator action keeps Playwright's own 30 s and said nothing about the page.

### The change
- `actionReading` (test-bounded.mjs): on an action's timeout, it reports whether the page renders a frame. If no frame, it adds `stallWhere`'s reading: busy or idle, and where the page stopped. If the page still renders, it reads the element across two frames and reports whether it is detached, hidden, disabled, moving (its box before and after), or covered at its center (by what). It also lists every running animation on the element or an ancestor, and whether each one ever ends.
- The hook guard (test-hooks.mjs): `hooks.click` and the new `hooks.scrollIntoView` add that reading as one `why it never became actionable:` line to Playwright's error. `checkClicks` now refuses a bare `.scrollIntoViewIfNeeded(` as well, and test-chrome's 15 bare calls now go through the guard. On a timeout, `hooks.need` checks for frames before it blames the hook. Before, a frameless page read as "hook did not appear in the rendered DOM", which was #2183's `figma light` variant on #4465.
- test-chrome's `stopped()` keeps the reading whole, as the last part of a case's failure.

### Proof
Section 20 gets a self-check that builds each state on a page of its own: a covered control, a control under an infinite animation (for both click and scroll), and a page that goes busy while the click waits, plus `need` on that page. Each reading is asserted by literal words. Review follow-up: `stopped()` is held to keep the line whole and last, on a built error with a reading past 200 characters and on the covered click's own error, and a script (Web Animations API) animation is named `script`, since its `id` defaults to `''`.

### Not fixed: the stall itself
**Ruled out, from the CI logs:**
- A covered control: when covered, Playwright logs "… intercepts pointer events" on every retry, and no CI log has it.
- A moving control, or an animation or transition that never settles: Playwright logs "element is not stable", and no CI log has it. The suites also zero the chrome's motion variables, and `prefers-reduced-motion` would only matter if a frame were drawn.
- A disabled or hidden control: there is no "not enabled" or "not visible" line either.

What is left is the reading #2183 recorded: a renderer main thread that answers no script, draws no frame for 60 s more, and cannot be paused in JavaScript.

**Not reproduced here:** a scratch loop drove Type's italic chips (scroll, then click, both text types, all three choices) and then Color › Interactive's link picker. It ran 5 browser processes in parallel with 2 CPU burners on 4 cores, and Inter, Inter Display, JetBrains Mono and Playfair Display were hidden through a fontconfig `rejectfont`, as on CI's runner. Result: 400 cases, about 7,000 actions, no frameless stall, and no action slower than 12 s once the harness could tell "slow" from "frameless". That matches #4465's 0 / 471 and #4612's 2 / 308. The loop could also gdb the stuck renderer, but headless-shell has no symbols, and an idle renderer's main thread waits in the same `pthread_cond_wait` that a blocked one would.

So the cause is still #4342's open question. This change makes every click and scroll that meets it say so, instead of failing as a bare actionability timeout. No timeout was raised and no `force` was added.
