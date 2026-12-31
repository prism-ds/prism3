## (2026-12-31) — Two plan fields the old-record check let through are asked about (#6968)

**What changed.** `plansOwn` (#7016) refuses any plan field it has no question for, so a new one leaves a part named. The review found two it accepted without fully asking: `visible: false` with no `visibleProp`, where a part
somebody showed passed and the update hid it again, and a `nestOverrides` entry with a key it doesn't know. Both are refused now. **No plan does either today:** the review read all 4,576 nested parts.
