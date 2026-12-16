## (2026-12-15) — Two stale pointers after the gate list and its rationale moved (#5397 L8)

**What changed.** Two lines still described where things were before #5398 and #5400:
- `CONTRIBUTING.md` §4 said an agent's edit of `CLAUDE.md` is held to the rules "the gate list included". Since #5400, `CLAUDE.md` holds no gate list. It points at §3 and `ci.yml`, and `lint-doc-gates.ts` keeps those pointers in it. The line now says so.
- `docs/lane-quick-reference.md` sent a lane to `CONTRIBUTING.md` §3 for the gates' rationale. Since #5398, that is in `docs/gates-reference.md`. The line now points there for why each gate exists, and keeps §3 and §4 for who runs what and `Gaps`.

Docs only. No rule changes.
