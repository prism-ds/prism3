## (2026-12-05) — Studio: the reduced-motion caption's DRAFT mark removed (#4693)

**What changed.** The owner approved the durations section's reduced-motion caption, `reduced ${ms}ms`
(`MOTION_PREVIEW_COPY.durations.reducedTurn`, `apps/studio/src/preview/motion.ts`), as written (#4693,
decision A, 2026-12-05). Its trailing `// DRAFT` mark became a one-line approval note, in the same form as
the #2790 note below it. The string and every behavior are unchanged.

**What else marks it.** Nothing. A search of the repository for the string, for `reducedTurn` and for DRAFT
lists found no other place that holds this caption as DRAFT: no copy-for-approval block in the progress log or
a pending entry names it, and no gate reads `// DRAFT` comments. The DRAFT marks in `motion.ts` are
comments for readers; the only DRAFT checks in the gates (`test.ts`, #2648 and #2888) look for the word in
shipped component strings, not in Studio source comments. So no gate fails when this mark changes, and no
mutation can show one failing.

**No change note.** A comment-only change in `apps/studio/` changes no engine behavior and no committed
artifact, so it owes no `ENGINE_VERSION` bump (`packages/engine/changes/README.md`: a change that owes no
bump carries no note). `CONTRACT_VERSION` unchanged.
