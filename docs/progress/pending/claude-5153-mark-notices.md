## (2026-12-21) — Provider mark notices state the owner's decision (#5153)

**What changed.** `marks/NOTICE.md`, `icons/NOTICE.md` and the `_note` in `marks/provenance.json` said the marks must be
refactored before the repository goes public. The owner decided to keep the marks as they are and accept the risk
(Q-PM1 E, 2026-12-21), which replaces that condition of Q-B1 B (#2343). The three texts now say that the marks belong
to their owners, that Prism3 claims no rights in them and grants none, that they are included as standard UI-kit
artwork by that decision, that the decision is not permission from any owner, and that anyone using a mark must follow
its owner's own terms. The statement says it doesn't cover `payment/generic`, Prism3's own card. The `provider-logo` def's
maintainer notes, the payload manifest, the gate's header and messages, the CI comment and the PR template repeated the
old condition and now cite the new decision.

**What a diff cannot show.** The records themselves are unchanged, and many still say "if the repository goes public
the refactor in marks/NOTICE.md applies first". So the notice and the `_note` say that this condition no longer applies
and that what those records say about sources, rights holders and terms still stands. That sentence is also what `lint-mark-provenance.ts` reads: its rule
is still the phrase "goes public" in both files. A later edit that drops the sentence fails the gate, and would leave
the records citing a condition nothing explains. The gate does not check the rights statement.

**Not changed.** No artwork, no record, no gate rule. `docs/42-current-decisions.md` has no row for Q-B1, so none was
updated. The 2026-10-26 log entry that recorded Q-B1 B stays as written. No change note: nothing a consumer receives
moves; the one regenerated file is `schema/component-maintainer.json`, which is maintainer-only.
