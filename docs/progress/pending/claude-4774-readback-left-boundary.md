## (2026-12-02) — The readback description matcher holds its left boundary by a hand-typed case (#4774)

Found in the #4773 review. `apps/plugin/test-readback-parity.ts` checks its own-name matcher, `carriesOwnName`, against
cases typed by hand (docs/34), but none of them was a longer name that *ends* with the variable's own name. So nothing
in that file held the matcher's left boundary: the reviewer dropped the `(?<!NAME_CHAR)` lookbehind there and every
readback assertion still passed. `packages/tokens/check-code-syntax.mjs` carries that case and failed under the same
mutation.

- **What changed.** Two hand-typed cases join the readback file's `description matcher (#4750)` list, matching the
  `.mjs` file's: `See x-pds3-color-brand.` for `pds3/color/brand` ("a longer name that ends with this one", must not
  match), and `Body text, --pds3-color-text-primary` ("the --name at the end", must match). Both files now type the
  same 7 cases. No matcher code changed, and no new arm: the label still cites #4750, which is registered.
- **The mutation, failing by name.** With the lookbehind dropped from the readback `carriesOwnName`,
  `test:readback-parity` fails `description matcher (#4750): a longer name that ends with this one is not the
  variable's own code name ("See x-pds3-color-brand.")`. Before this change the same mutation passed.
- **Correction to the #4750 fragment.** It said nothing was loosened. Every own-name spelling is still caught, but the
  old `--<prop>` substring also flagged `foo--pds3-color-brand` and `---pds3-color-brand`, which name other properties
  and no longer count. That fragment was still pending, so it is corrected in place.
- **Why the risk was small.** A missing left boundary only adds false positives, never a miss, and today's
  descriptions would pass either way. The gap was in the independence claim, not in what shipped.
