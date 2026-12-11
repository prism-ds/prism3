## (2026-12-07) — The nightly Type-page stress run goes from 3 lanes to 6, for a week at most (#4465)

The stall that #4465 hunts comes about once in a hundred chrome shard runs, so the nightly stress run of the Type-page
sections finds one only slowly at 3 lanes. On 2026-12-07 the owner approved doubling it to 6, about 400 runner minutes
a night in place of 200, with wall clock unchanged at about 70 minutes because the lanes run side by side.

The change is the lane matrix in `.github/workflows/stall-stress.yml` and its header comment, nothing else:
`fail-fast: false` and every timeout stay as they were, and the script is untouched. The header records the rule that
ends it: **back to 3 after a fingerprinted hit names the cause, or after 2026-12-14, whichever is first.** Whoever
lands that hit, or reads this after 2026-12-14, owes the one-line revert of `lane: [1, 2, 3, 4, 5, 6]` and the header.
