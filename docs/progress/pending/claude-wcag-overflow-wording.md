## (2026-12-21) — The overflow rule says what WCAG asks and what we ask, and its arm reads clauses (#1758)

**What changed.** The build-component skill's section on truncation now states "wrap by default" as a Prism3 rule
stricter than WCAG, with exceptions held to WCAG's "available, with an indication" (owner decision E1). It also
separates 1.4.4 (200%) from 1.4.10 (reflow at 320 CSS px), adds 1.4.12 text spacing, says a tooltip must also be
persistent and the trigger must show that more exists, and says a native input is exempt from the ellipsis rule but
not from growing with its text. The `#1758` arm's clause test is now a phrase test, and its admissions are typed per
sentence instead of per def.

**Why / what a diff cannot show.** The old clause was a bare keyword list, so "truncates without a tooltip" passed on
`without`. A per-def admission also let a new truncating sentence ride in beside an admitted one. The new clause needs
a negation immediately before the truncation word, or the full text named as reachable or available. Planted sentences prove it
fails on a bare `without`, `scrolls` and `reachable`. Skill and test only: no def prose, emitted artifact or contract
name moves, so there is no change note. Height-as-floor, spacing and reflow bullets for the skill are the next PR in
the audit's split, after the owner's decision A.
