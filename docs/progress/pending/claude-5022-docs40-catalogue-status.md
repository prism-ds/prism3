## (2026-12-13) — docs/40's catalogue is marked against the defs: built, to author, and each def's brief (#1696)

`docs/40` was the August plan with one status note under it. The note gave a count, and its §1 still
called seven defs "what exists". The refresh keeps every decision in the doc (§4 out-of-scope, §5 substrate)
and changes only what says what is built.

### The change

- **§3 status table.** One row per component of the eighteen: built or to author, the def ids it became, the
  PR that added the def's file, and its brief under `knowledge-base/components/`. The def ids were read from
  `componentDefs`; the PRs from each def file's first commit. `card` is the one row still to author.
- **No typed count.** §1 is now headed as the August snapshot and points at `componentDefs`; §2 already did.
  The table is dated, so it can go stale without being false, and says to re-measure before relying on a row.
- **Defs with no brief of their own.** Listed from every def file's header: the defs with no brief at all
  (`button-group`, `card-number-field`, `code-input`, `counter`, `focus-ring`, `page-nav`, `provider-logo`,
  `sign-in-button`, `step-item`, `steps`, `veil`, `wallet-button`), and the ones extracted from another brief
  (`field-label`, `field-message`, `password-field`, `search-field`, `icon-button`, `flush-icon-button`).
  `image` is the old `image-placeholder`, and has `image.md` now.

### Checked, not changed

The eighteen's briefs all exist in the knowledge base. `docs/40` states a count nowhere now, so the issue's
24 and the 26 in its comment are both moot. The count today is whatever `componentDefs` holds.

No shipped string moves, and no engine behavior: no change note.
