## (2026-12-17) — The `disabled` prop no longer says native disabled removes a control from the accessibility tree (#4372)

**What changed.** Button, IconButton, FlushIconButton and SignInButton (and the derived defs that carry them) now say native `disabled` removes the control from the tab order, and stop there. SignInButton's code-only line made the same claim and is fixed too.

**Why / what a diff cannot show.** A natively disabled `<button>` leaves the tab order but stays in the accessibility tree, exposed as disabled, so "and the accessibility tree" was false. The fix drops the clause and adds no new words, so there is no copy for the owner to approve; if the owner wants the true half said (announced as disabled), that is a wording call left open on the PR. The arm in `test.ts` reads every def's `disabled` prop and every shipped sentence for the false claim, against a literal pattern, not the def's own text.

Review follow-up: the same false contrast survived in FlushIconButton's exposed-state line and Counter's stepper line ("rather than native disabled, so it stays in the accessibility tree"). Both drop the clause; Counter says the tree membership one sentence earlier. The arm now fails a sentence that pairs native disabled with leaving the tree, or contrasts "native disabled, so it stays" in it.
