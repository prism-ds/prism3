## (2026-12-21) — Every emitted token goes through a DTCG validator (#636)

**What changed.** `packages/tokens/dtcg-validator.mjs` is TokenPress's validator, copied with its type annotations removed and no rule changed. A new gate, `check:dtcg-shape` (`verify.ts` id `dtcg-shape`), runs it over all 37 committed `packages/engine/out/*.tokens.json`. No emission changed, and TokenPress's own copy is untouched.

**What it found.** Nothing that no one knew, and one place where the validator is stricter than the spec. It rejects a font family written as one string, which Format §8.3 allows. In the canonical `<brand>.tokens.json` it rejects CSS color and length strings and the types `spring` and `linearEasing`; that file is the engine's own tree, and the projection already writes the object forms (#4123) and leaves those types out (#642). All four are held for the owner on the PR. The gate pins each by file kind, code, path and written form, prints the counts, and fails when a pin stops matching.

**What a green run doesn't say.** The validator recognizes `duration`, `cubicBezier`, `strokeStyle`, `transition`, `gradient` and `border` as experimental and never reads their values. So the projection's string durations, a known departure from Format §8.5 (owner decision A on #4123), pass it silently. The run prints how many tokens that leaves unread, so the gap is on screen and not only here.

The validator's other differences from the published spec are #5643.

**Traps for whoever changes it.** The validator only warns on a type DTCG doesn't define, so a gate that read `isValid` alone would pass the very mutation the issue asks for; this one fails on every warning except `EXPERIMENTAL_TYPE`. The validator also reads a group that carries `$type`, `$description` or `$extensions` as a token with no value, though Format §6.3 allows all three on a group. No emitted group carries one today; the day one does, this gate will report `MISSING_VALUE` for it, and the validator is what's wrong.
