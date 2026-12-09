## (2026-12-09) — The token contract names the tinted outline wash (#5208)

The house brand moves to `outlineInteraction: solid-tint` in #5185 slice E (#5205). No brand had set that lever before, so the `interactive.<color>.subtle-fill.hover|pressed` family it emits, and the `inverse.` twins, was in no contract corpus member's emission. The contract named only `primary.subtle-fill.selected`, which `overlay-neutral` brands also emit. The Button spec supplement binds `subtle-fill.hover|pressed` by name, so `lint-spec-supplement` failed `[CODE NAMES] button` on #5205.

### The fix

A corpus member, `minimal-solid-tint`: `MINIMAL_BRAND` with the one lever pulled, the same shape as `minimal-levers`, so every path it adds is attributable to the tinted wash. It removes nothing from the guaranteed set, which stays at 726. It adds 17 brand-dependent names (359 now).

### Why `CONTRACT_VERSION` did not move

The lane was briefed to raise the contract minor before `--accept`. `token-contract.ts` refuses that: "CONTRACT_VERSION is AHEAD of the baseline with nothing to record". `classify` reads only the guaranteed set, and docs/30 says a path moving in or out of `brandDependent` changes the corpus, not the promise. The gate is right, so the baseline is accepted at 17.0.0 and the change is an informational one.

### The gate that holds it

`token-contract --check` fails when the member is dropped, because the baseline's corpus and brand-dependent list no longer match. But dropping the member and re-running `--accept` passed every gate on `main`, since no committed brand uses `solid-tint` yet. `test.ts` now builds the sparse input at each of the four `outlineInteraction` values, a literal list, and asserts every emitted path is a name in the committed baseline. That arm fails by name on the re-accepted mutation, whatever the house brand ships.
