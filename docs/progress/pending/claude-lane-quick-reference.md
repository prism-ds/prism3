## (2026-12-11) — A short lane card, and a build lane runs what its change touches

**What changed.** New `docs/lane-quick-reference.md`: one page a build, fix or review lane reads instead of the long docs (worktree setup, wip commit before mutation, entry and note formats, choosing gates, mutation-fails-by-name, comment headings, footers, DRAFT strings, no self-verdict). `CLAUDE.md` points to it where lanes are told what to read.

**Owner decision, 2026-12-11 (usage economy).** In principle 4's "Who runs what", a build lane no longer runs the full `npm run verify` before Ready: it runs the gates its change touches plus a mutation that fails by name, and CI's full `gates` job on the exact head is the arbiter for the rest. `CONTRIBUTING.md` §3 ("Reviewing a PR") said the author still runs the whole list; its sentence now agrees. `lint-doc-gates.ts` and `lint-layout-claims.ts` do not read either sentence. The gate list itself is unchanged, and the Ready comment's `Gaps` names what a lane left to CI.

**For the owner.** This edits `CLAUDE.md`; per Q-HY4 A the diff is yours to review before merge.
