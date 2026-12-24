## (2026-12-23) — The PR template is short enough to fill in (#6043)

**What changed.** `.github/pull_request_template.md` goes from 98 KB to under 9 KB. Its Gates section had a checkbox and a paragraph of rationale for each gate. It is now two boxes, the run's summary line and the mutation, over a collapsed list of the gates' bare commands. Two lines that were wrong are gone: "don't skip any locally either", which the row under it contradicted, and `major` as a change-note class, which the gate refuses below 1.0.

**Why the command list stays.** `lint-doc-gates.ts` holds the template's Gates section to every gate step in `ci.yml` (`GATE_REGIONS`). Dropping the list would have meant loosening that check, so the list stays, one command to a line, and the check is unchanged.

**Nothing was told only there.** Before the cut, each row's issue numbers and wording were compared with its gate's own header and its section of `docs/gates-reference.md`. Every gate has at least one of the two. The one incident found in neither is an old count in the icon component's prose ("40 sources" after the set grew to 43), which `lint-icon-count.ts` caught when it landed.

**The other reader.** `lint-shape-index.ts` listed the template among the files that must cite a numbered shape of `docs/34`. The citations were in the rationale, so the template leaves `CITING_FILES_FLOOR`. The same citations are still held in `docs/gates-reference.md` and the gates' headers.

No emitted token moves and no engine version change: under `packages/engine/` only a lint gate's own list moved.
