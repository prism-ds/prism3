## (2026-12-05) — Update file stops marking already-deprecated members again (#4929)

On a duplicate of the template, an Update file run marked 2 Wallet button members deprecated, and the owner saw no matching line in the check. This came up twice: through the bridge's `update-components` apply (JOB 129) and through the panel (JOB 132, comment 7432080030).

### Diagnosis

- **The members should be deprecated.** They are `provider=google-pay, size=small` at `rest` and `focus-visible`, left over from a build before the style axis. Google Pay has no small size (Q-W2 A, Q3174.4 A, `heightExclusions` in `wallet-button.ts`), so the plan has no member at that coordinate. A fresh build has no such member, and its update deprecates nothing (measured in the shim).
- **The apply follows the plan.** The apply marks `SetPreview.drops` and nothing else (`update-apply.ts`, the DROPS block). That list comes from the same preview the confirm's hash covers. In the shim, a first deprecation is listed in the check's line ("6 to mark deprecated") and in the panel's row ("6 kept and marked deprecated"), and the apply marks exactly those.
- **The gap.** The plan never read the set's own record of the members it had already deprecated (`RETAINED_KEY`). So a retained member was planned as a drop on every run, forever. Each check said "to mark deprecated" and each apply said "N marked deprecated", though nothing new was written. A set that held one never read up to date. The template was updated after the style axis landed, so its two members were already deprecated. Every duplicate's first run then claimed to deprecate them again. The panel runs a set only when the ledger reads it due, so the claim surfaced only on a run where the set was due for another reason. Here that reason was the #4895 description.

### The change

- `retainedOf` (`update-plan.ts`) returns the members named in the set's record that still carry the deprecation prefix. It reads them off the live set on every check, as the updates-off mark is read, and never from a kept view. `RETAINED_KEY` and `DEPRECATED_PREFIX` moved into `update-plan.ts` with it, and `update-apply.ts` re-exports them.
- `dryRunSet` counts such a member under `counts.retained`, not as a drop, unless the plan now renames it. `noChanges` counts it as accounted for. A designer who removes the prefix from one makes it a drop again, and the check lists it, because the apply puts the prefix back.
- No new copy. The existing "N to mark deprecated" and "N kept and marked deprecated" now count only members that run will actually mark.

### Tests

`test-update-apply.ts`, the new `retained/` arm. Wallet button is built with the Google Pay small exclusion lifted. The six coordinates are typed by hand. The first check lists them in its line and row, and the apply marks exactly those. The second check lists none, and its apply marks nothing and saves no version. The prefix-removed member is listed and re-marked on its own. Mutation: dropping the `retainedOf` arm fails `retained/again dry run`, `/again row`, `/again apply`, `/unmarked dry run` and `/unmarked apply` by name.

### Not changed

- **The panel's Theme-first re-check.** A set the scoped check reads as blocked only by Theme's variables (#3421) shows "Updated after Theme" and nothing else. The check after Theme then applies without showing its counts. That is a second way a run can do something its list didn't show. It applies to every kind of change, not only deprecations, and it is an owner decision (#3421), so it is raised on the issue rather than changed here.
