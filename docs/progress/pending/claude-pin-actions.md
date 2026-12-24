## (2026-12-23) — Workflow actions are pinned to commit SHAs (#5999)

**What changed.** The 57 `uses:` steps in `ci.yml`, `deploy-freshness.yml` and `stall-stress.yml` name an action by its commit SHA, with the release in a comment. Dependabot proposes updates once a week, in one pull request. `lint-doc-gates.ts` fails a `uses:` that isn't pinned, one with no release comment, and one action on two SHAs.

**Why / what a diff cannot show.**
- **Nothing CI runs changes.** Each SHA is what both the release tag and the major tag pointed at on 2026-12-23, read with `git ls-remote` from the action's own repository: checkout v7.0.1, setup-node v7.2.0, cache v6.1.0, upload-artifact v7.0.2, download-artifact v8.0.2.
- **`fold.yml` keeps its two tags**, held for the owner with the rest of that workflow. `UNPINNED_WORKFLOWS` names it, and the gate fails if it is pinned and still listed.
- **The one install definition now compares an action by name.** It held `actions/cache/restore@v6` word for word, so every update would have had to change it too. The version is the new check's to hold.
