## (2026-11-28) — The Figma bridge asks the person before prune deletes, and a cancelled call drops its question (#4646, #4678)

The owner's Q1 A on #4677 named `prune` (confirm) as the next write the bridge asks the person about. This reuses
#4677's mechanism as it stands, with no second path: `askBeforeWrite` now asks for either write, and a pure
`writeQuestion` picks the question.

- **What the person sees.** `Delete stale items from this Figma file?`, then how many styles, modes, variables and
  collections the preview's `prunePlan` holds, counted as the plugin's `prunePlanCount` counts them, plus the canvas
  labels or backdrops in `staleFurniture`, which the same confirm removes. The counts come from the newest `prune` run
  on this bridge whose `data.previewHash` the confirm echoes and which removed nothing (`checkFor` now takes the
  command). A preview the bridge can't read is said, not guessed (Q3 A). A preview that found nothing stale isn't asked
  about. Revision gating, decline, cancel, a failed question, a timeout, the task order and every arm are #4677's, as
  approved (Q4 A). The decline, cancel and error answers now name the command they held back; `update-components`'s
  read exactly as approved.
- **#4678, item 1: cancel.** `elicitInput` now gets the request's own `signal`. Before, a client that cancelled
  `figma_run` while the question was up left the question open for up to ten minutes, and a late accept still wrote.
  Now the SDK sends `notifications/cancelled` for the question and drops any answer after it. `elicit/cancel-call`
  cancels mid-question, then answers accept anyway, and asserts nothing reached the plugin.
- **#4678, item 2: a real timeout.** `--elicit-timeout-ms` (default ten minutes) sets how long the question waits. The
  suite's bridge runs at 4 seconds, and `elicit/timeout` leaves a question unanswered: `figma_run` returns the "couldn't
  be asked (Request timed out)" answer after the timeout, not before, and nothing is sent. Before, the timeout path was
  held only through the error branch it shares with `elicit/bad-answer`.
- **Left alone, and asked.** `update-components` also overwrites variants with no as-built record by default
  (`noRecordFor` → `update`) and can drop variants, and nobody is asked about either. The behavior is unchanged here;
  it is an owner question on the PR.
