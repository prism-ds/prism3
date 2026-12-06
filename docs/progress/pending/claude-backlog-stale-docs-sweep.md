## (2026-12-06) — Stale counts and claims in docs and comments, one sweep

One PR for the docs-staleness items the 2026-12-06 backlog audit found still wrong on `main`. Each line was
re-checked against `origin/main` before it was edited, and each correction says where to look rather than
restating a number, where the number has no gate behind it.

- **#690, `docs/36` §2.** "6 MCP tools ship" now points at `toolDefs` in `mcp.ts` and `tools/list` (there are 8).
  `test.ts` lost its "2,000-assertion" figure, `mcp-test.ts` lost its "49" (it prints 144), and the "497 pinned paths" now say `token-contract.ts --check`
  prints the count (726 today). "Both skills are single files (115 / 154 lines)" now says each skill under
  `skills/` is a single `SKILL.md`, and the row records that `docs/public/llms.txt` has shipped since it was
  scored. The verdicts are unchanged. `preview.ts`'s "8 components / 25 variants" was measured and is still
  right, so it stays.
- **#797, `docs/28`.** #739's decision gets the heading form §5.1 uses, `### 5.6 Decided (2026-08-12, #739)`,
  dated by the owner call rather than the close, with its row in `schema/decisions-index.json` and in `docs/42`.
  §5 item 5 points at it. An inline note would have stayed outside the index.
- **#838.** The bare "#101" in `theme-brand.ts`, `tree.ts` and `docs/05` (a third site the brief did not name)
  now describes the DTCG gradient gap as an open design-tokens CG gap, the pattern `theme-gradient.ts` uses. No
  emitted file carries "#101", so nothing regenerates.
- **#877, `docs/13` §3 (narrowed).** The 2026-07-03 "extraction-only" reading stays, dated, and the "Where
  we're ahead" paragraph is struck through and followed by the correction: Specs CLI has a `render` write leg
  now, and Prism3 is upstream of it, not ahead of it. The issue's second ask, a dated entry for the August
  article with its own reading, is not done: the article is not in the repo, and the issue quotes its
  `render` and `transform` commands but not the architecture (hub posture, four edges, ADRs, `analyze`) the
  entry would read.
- **#885.** `README.md`'s "Where to go next" and `CLAUDE.md`'s read-first list each gain one line that names
  `docs/42` and, in the same line, the component strategy in docs 38–41, starting at `docs/38-arcs.md`.
  The first draft said `docs/42` routes to 38–41. Review found it has rows into 41 only, so the line names the
  docs directly. No gate reads backticked paths in `CLAUDE.md` (#5070), so that line was checked by hand. One line each, not four, because the issue warns that a
  read-first list that grows by appending stops being one.
- **#1111.** The glyph-geometry mutation record in `ci.yml`, `CONTRIBUTING.md` and the PR template no longer
  pins "2274 passed": it says the suite stayed green, which is the finding and does not drift.
- **#1696, `docs/40` §2.** "Three of the 45 have defs today" is now dated to when the plan was written and
  points at `componentDefs`. The tranche table refresh the issue also asks for is not done.

### Two items narrowed or held, and why

- **#745.** `docs/19` §7 item 2 no longer says the retired WC-primary ordering "has a stated lean". `docs/27`
  Idea 2 is not re-scoped: `docs/48` §8 (2026-12-02) asks the owner which AEM population comes first and which
  Universal Editor target a recipe serves, and the re-scope would answer both. The paragraph that said to wait
  for a second-model validation run now records that the run landed (#759) and that the re-scope waits on
  `48` §8. The follow-up #745 asked for, the four CMS-projection gaps in `ComponentDef`, was never filed; it is
  #5014 now.
- **#1837, held.** The premise was that `apps/studio/src/main.ts` imports under `tsx` after #896. It did, until
  #4014 put `leaveGuard(window)` at module scope: with `PRISM3_HOST` set to `'web'` the import fails with
  `window is not defined`, and with `'figma'` it succeeds. Rewording the comments to "imports under `tsx`" would
  ship a false claim, and rewording them to the new reason would go stale again once the regression is fixed.
  Filed as #5013; the comments wait for it.

### Not done

Nothing gates numeric claims in `docs/`. This sweep removes the literals it touched instead, the option #690
recommends for a scoring doc.
