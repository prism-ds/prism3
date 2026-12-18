## (2026-12-17) — `test-update-apply.ts` stops describing Switch.Row as it was before #5435

**What changed.** #5467 (#5435) moved Switch.Row out of the `rows3153` and `rows3173` loops, but parts of the suite's text still described the row as it was before. This PR fixes that text only:
- The suite header no longer lists Switch.Row under `rows3153` or `rows3173`, and it gains a `switch5435/…` entry.
- The `rows3153` comments drop "Switch.Row's flow unchanged" and "updated around the kept gap".
- The `STACKED` flag was always true once Switch.Row left the loop, so it goes, along with the two branches that never ran. Those were the `rows3153/hand edit kept` assertion and the "content still holds [label, controlCell]" label.
- The #5435 section's title and comment said every node keeps its id. Its own `switch5435/kept` assertion holds that `content`'s subtree is rebuilt, the reflow the owner accepted, so the title and comment now say that.

**Test.** The suite runs the same 1282 assertions as on main. The header's mutation (Switch.Row's row justify back to `start`) still fails `switch5435/structure` by name.
