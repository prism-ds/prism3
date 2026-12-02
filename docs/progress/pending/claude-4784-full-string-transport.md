## (2026-12-02) — The CLI paste path's code syntax travels whole when it is not the spelled-back name, held by a test (#4784)

Found in the #4779 review. The paste payloads in `packages/engine/materialise-to-figma.ts` send a WEB code syntax as
`1` when it is the variable's own name spelled back (`/` → `-` in `var(--…)`), and as the full string otherwise. On
all five committed brands every shipped code syntax is the spelled-back one, so the full-string branch never ran under
any gate. The reviewer made `webOf` always send `1`, and every arm of `apps/plugin/test-paste-code-syntax.ts` still
passed.

- **The new arm.** A synthetic brand, `synthetic-4784`: the house brand's committed `out/figma` tree, read from disk,
  with one row per variable pass given a hand-typed code syntax that is not its spelled-back name. It is registered
  in memory with `registerFigmaTree` (now on the `@prism3/engine/harness` entry), and the real payloads paste it
  into the file shim. The five expected strings are typed in the test, never derived from the plan or the encoder.
  One is a near miss (`var(--pds3-motion-duration-ms-40-renamed)`), so a prefix compare can't pass it. The renamed
  rows' neighbors are held to their spelled-back names too.
- **The count is now writes.** Each pass's `codeSyntax` counted every row with a shipped name, so a refused write
  still counted and a re-paste reported 815. `stampCS` now returns 1 only for a write the host took. Two arms hold it:
  a refusal reports 814, and a re-paste over a stamped file reports 0. The #4741 change note is another merged PR's
  declaration, which `lint-emission-version.ts` refuses to let a later diff edit, so the correction is this PR's own
  `patch` note. The #4741 progress fragment was still pending, so it is corrected in place, along with its growth
  figure (`palette` grew most, +710 B, not `motion-vars`).
- **Mutations, failing by name.** `webOf` always sends `1`: `#4784 each of the 5 hand-typed code syntaxes lands
  whole, one per variable pass` fails, listing all five. The decoder drops the last character of a whole string:
  the same arm fails. `stampCS` back to the old count: both `#4784` count arms fail (815 reported, want 814 and 0).
  The suite floor goes from 13 to 19.

### Trap for whoever re-verifies

`registerFigmaTree` refuses an id with a committed tree, so the synthetic id must never match a brand under
`out/figma/`. `test.ts`'s motion arm re-derives the `1` encoding inline, so it stays DRY with `webOf`; this arm, not
that one, is what holds the full-string branch.
