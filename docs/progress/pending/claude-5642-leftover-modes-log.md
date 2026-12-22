## (2026-12-21) — The run log names every leftover mode on `core` (#5642)

**What changed.** #5642 Q4 A (owner, 2026-12-21). Apply Theme named an old `core` mode only where its name matched a brand in the file (#5356), so a file whose new theme had no such brand said nothing, though Clean up offered the mode. `runApplyTheme` now also returns every other leftover `core` mode (`lm`), and the run log names them and points to Clean up. Nothing is removed by Apply. The wording is DRAFT for the owner.

**One rule, two readers.** The stale-mode rule moved out of `computePrunePlan`'s mode arm into `staleModesOf`, and both the run log and Clean up call it, so the line can't name a mode Clean up wouldn't list. That includes the engine's stamp (#1581): a mode a designer added is not named. A file from before the stamp has all its modes seeded as the engine's on the first apply, so its leftovers are named.

**Not covered.** The agent paste path has no such line, for old brand modes either. `core` only: a leftover mode on `color` or `layout` that matches no brand is still named by Clean up alone.

**Tested by** `test-prune-main.ts`'s `#5642` arms through the real `main.ts`: a leftover matching no brand, one matching beside one that doesn't, and none.
