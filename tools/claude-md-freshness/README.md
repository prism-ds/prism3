# `tools/claude-md-freshness/`

Moved from `tools/CLAUDE.md` (#5397), which now only indexes the tools.

`mutations.sh` — the mutation battery for `.claude/hooks/session-start-claude-md-freshness.sh`, the
SessionStart report that answers *"is the `CLAUDE.md` this session obeys the current one?"* (#1110). It
builds a stale world out of a bare repo in `$TMPDIR` plus two clones taken before the remote moves, then
runs the check in it. Local `file://` git only — no network, and it never touches this checkout.

**It is the odd one out in this directory: it asserts and it exits non-zero.** That makes it gate-shaped
by the split at the top of this file, and #1123 (owner-confirmed) **wired it into `ci.yml`** — the one
`tools/` battery that is a gate. #1110's original *"no gate, no CI step"* was a scope decision, not an
environmental impossibility, and #1123 reversed it: the battery is every-arm local `file://` git in
`$TMPDIR` with no network and no dependence on this checkout's history, so it runs cleanly under CI's
shallow (depth-1) checkout — confirmed from a depth-1 clone before wiring. The CI step, `verify.ts`'s
`GATES` entry, and the three checklists all name it **for the DETECTOR** — *"the CLAUDE.md-freshness
detector still flags a stale checkout"* — never *"CLAUDE.md is fresh"*, and that naming was the owner's
one condition on wiring it. The reason is the conceptual hazard the gate must not paper over: what
genuinely cannot be a gate is the *subject*. A stale checkout is internally consistent (`docs/34` shape
17), so anything running inside the tree — CI included — reports clean over a stale world, and CI can
never check whether *this* checkout is current. `mutations.sh` tests the DETECTOR, a different subject
from the thing the detector detects, and the name keeps that distinction visible to whoever reads a
green run.

**Two of its three arms invert the usual direction, so read the arm's own wording rather than the
exit code.** M1 mutates the world and the check must FIRE; **M2 mutates the check** — drops the fetch,
reads the local `origin/main` — and the mutant must GO SILENT over a world the real check fires on,
because a mutant that still fires would mean the fetch is decoration; M3 mutates the environment and the
check must say CANNOT DETERMINE. The trap that cost a rewrite is recorded in the file's header and is
worth knowing before adding an arm: **running the real check in a clone fetches, which moves that
clone's `refs/remotes/origin/main` and silently repairs the stale world for every later arm.** One
shared clone made M2 read a repaired ref and "fire", which reads as *the fetch does not matter* — the
opposite of the truth, out of an arm that looked green. Each arm now asserts its own precondition.
