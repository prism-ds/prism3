## (2026-12-31) — live-css --accept takes an --allow for a key that drops on its own (#6898)

**What changed.** An `--allow` naming a rule no page draws any more is noted on its `dropped:` line, not refused. The verdict is `forgetVerdict`, held by three cases in `test-live-css.mjs`.

**Why / what a diff cannot show.** The check can't know a selector is undrawn: only the sweep does, about two hours in. So the check's advice to pass `--allow` is left as it is, and the accept stops failing over it. An `--allow` naming a key nothing forgets is still refused.
