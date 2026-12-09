## (2026-12-08) — Four stale docs claims corrected, and the Figma-description exception recorded (#5022)

The prose half of batch #5022. Each edit corrects a claim that is no longer true on `main`. There is no
rewording for taste.

### The change

- **#2452, `docs/42` "Maintaining this file".** It named only the table, but the gate reads the JSON baseline,
  `packages/engine/schema/decisions-index.json`, so following the section failed CI. It now names both places,
  says which checks read which, and recommends `--accept` for the baseline, which still leaves the table row
  to be written by hand. Since #4305 the gate reads the table too (its arm C), so the section says that as well.
- **#4010, `prism3-build-component` §6.** The example of a name that needs a schema change was "a tooltip
  `placement` axis". Dialog's axis put `placement` in `VARIANT_AXES` long ago. The example is now a table
  `density` axis, a name `VARIANT_AXES` does not hold.
- **#1696, `docs/40` §3.** A dated status note under the August tranche table: seventeen of the eighteen have
  defs, with the ids checkbox, radio and switch shipped under, and `card` has none. It is dated so it stays
  true. #5015 already replaced §2's typed def count with a pointer to `componentDefs`.
- **#4901, the voice standard.** It recorded no exception to column A's one-line rule, but the owner decided
  (2026-12-03, #4886) that a component set's Figma description carries its "Use when:" and "Avoid when:"
  lines in full after the summary. `docs/29` §4.2 gives the reasoning as a `Decided` section, indexed in
  `docs/42` and its baseline. `docs/voice-standard.md` §4 states the exception. This is DRAFT copy for the
  owner.

### Left open, with the reason

- **#877** is already done on `main`: #5015 rewrote `docs/13` §3. It is closed with a pointer.
- **#745** waits on an internal fact (which path each live AEM engagement is on) and on a re-scope of
  `docs/27` Idea 2, a strategy call that is the owner's.
- **#875** amends `docs/39`'s reader census, which that doc treats as its architecture, so it is the owner's.
- **#5076** rewords shipped guide and command-reference prose by the Updates drawer. It needs copy.
- **#1837** waits on #5013: `main.ts` still fails to import under `tsx` with the web host.
- **#1696**'s brief-to-def column needs the knowledge base, which is not in this repo.
