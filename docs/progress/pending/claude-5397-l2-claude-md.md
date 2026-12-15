## (2026-12-14) — CLAUDE.md: rules without the history (#5397 L2)

`CLAUDE.md` is read on every turn of every lane, so it now holds only rules: 3,255 words before, 980 after. It keeps the layer table, where to start, the hard limits, `npm run verify`, versioning, the owner's decision boundary, and #2921's paragraph verbatim. Each rule is stated once without its incidents, and points to where the history lives. The restated gate list in principle 4 is gone. `CONTRIBUTING.md` §3 is the gate list.

### The gate change

`lint-doc-gates.ts` held three documents to the full gate list. CLAUDE.md leaves `GATE_REGIONS` and joins the README under the weaker pointer contract (`POINTER_DOCS`): it must name both places that hold the real list, `CONTRIBUTING.md` and `.github/workflows/ci.yml`. A trim can't cut the route from CLAUDE.md to the list, and no fourth copy of the list exists to drift. `CONTRIBUTING.md` §3 and the PR template are still enumerated against `ci.yml`.

### What else reads CLAUDE.md, and stayed green

- `lint-layout-claims.ts` reads the "What this repo is" table, so every layer row stays.
- `test.ts` #4203 requires the sentence that an untracked file the checkout overwrites has no recovery. #4214 forbids a wrong count of the whole-catalog exports, and the file states none.
- `lint-skills.ts` reads it as a must-read surface.
- The freshness hook, and `tools/claude-md-freshness/mutations.sh`, compare the file with `origin/main`, not its text.

Principles stay numbered 1–6, so the many "CLAUDE.md principle N" citations in comments and docs still land on the right rule.

Two docs still sent readers to the gate list in CLAUDE.md, and now point to `CONTRIBUTING.md` §3: `docs/lane-quick-reference.md` ("pick gates by reading the list") and `tools/CLAUDE.md` ("both checklists"). The L5 prompt audit (`/doctor prompt-audit`) found them, and its full findings are a comment on #5397.
