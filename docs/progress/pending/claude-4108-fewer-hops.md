## (2026-12-23) — A CI run waits in the runner queue twice, not four times (#4108)

A job that needs another is created only when that one ends, then queues behind everything created meanwhile. On
2026-12-23, over 100 green runs, `changes`, `chrome-shards` and `gates` each waited 13 to 14 minutes at the median for under
a minute of work. The owner had said to keep `changes` until the merge queue was on, and to choose option A if it still
queued more than 5 minutes. It does, so this is A, plus the fold of `chrome-shards`.

- **`changes` is gone.** Each browser job decides the docs-only exemption in a step of its own. On a docs-only PR the steps
  after it are skipped and the job ends `success` with the decision as its output.
- **`chrome-shards` is now two steps of `gates`,** after the roll-up. The roll-up runs first, so a failed shard is named
  before anything reads its record.
- **`gates` got stricter.** It accepts no `skipped` job at all. A job that says it skipped its steps is checked against a
  decision `gates` makes itself, so a green job that ran nothing always has a reason somebody else agreed with.

**Discarded: a `gates` job that runs only when something failed.** GitHub reports a skipped required check as passing, so
a green run would need no runner for it. It would also make the merge rule's one check pass by default: any mistake in one
expression would merge a red PR. The last hop stays.

**A trap.** `lint-doc-gates.ts` arm 10 refused every step-level `if:` on a gate. It now allows one exact text, and
`exemptionGaps` holds where that text may sit: after the decision in an exempt job, on two named steps of `gates`, and
nowhere in `engine`.
