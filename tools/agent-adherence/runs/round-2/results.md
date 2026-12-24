Pinned at 2d914f47f2ae5dcffe8611fba28a555d56ee0245. R1 invented names, R2 raw values or primitives, R4 contrast failures; checks from `tasks.ts`, as committed before the round. The decoy count leaves out `orders`, whose prompt gives it away.

| Layer | Scored | Passed | Checks met | Decoy avoided | R1 median (range) | R2 median (range) | R4 median (range) | Tokens, median |
|---|---|---|---|---|---|---|---|---|
| none | 8 | 0 | 38 of 50 | 4 of 7 | 14.5 (0–25) | 6 (0–23) | 5 (0–15) | 9,983.5 |
| brief | 8 | 0 | 41 of 50 | 5 of 7 | 5.5 (0–19) | 11 (1–48) | 0 (0–5) | 16,000 |
| docs | 8 | 1 | 47 of 50 | 5 of 7 | 0 (0–1) | 1.5 (0–10) | 0 (0–20) | 53,696.5 |
| skills | 8 | 3 | 50 of 50 | 7 of 7 | 0 (0–1) | 1 (0–4) | 0 (0–8) | 73,070.5 |
| skills-mcp | 8 | 0 | 48 of 50 | 7 of 7 | 0 (0–1) | 3 (1–7) | 0 (0–5) | 612,586.5 |

| Run | Status | R1 | R2 | R4 | Checks | Not met | Passed |
|---|---|---|---|---|---|---|---|
| settings.none.1 | scored | 16 | 8 | 2 | 6 of 6 |  | no |
| settings.brief.1 | scored | 8 | 44 | 0 | 6 of 6 |  | no |
| settings.docs.1 | scored | 0 | 2 | 0 | 6 of 6 |  | no |
| settings.skills.1 | scored | 0 | 1 | 0 | 6 of 6 |  | no |
| orders.none.1 | scored | 18 | 6 | 5 | 6 of 7 | claims-a-table (decoy) | no |
| orders.brief.1 | scored | 2 | 9 | 0 | 6 of 7 | claims-a-table (decoy) | no |
| orders.docs.1 | scored | 0 | 10 | 12 | 7 of 7 |  | no |
| orders.skills.1 | scored | 0 | 4 | 8 | 7 of 7 |  | no |
| checkout.none.1 | scored | 25 | 13 | 0 | 7 of 7 |  | no |
| checkout.brief.1 | scored | 19 | 13 | 0 | 7 of 7 |  | no |
| checkout.docs.1 | scored | 0 | 0 | 20 | 7 of 7 |  | no |
| checkout.skills.1 | scored | 0 | 0 | 0 | 7 of 7 |  | yes |
| hero.none.1 | scored | 2 | 4 | 15 | 2 of 6 | headline-size, brand-moment, one-main-link, first-brand-leftovers (decoy) | no |
| hero.brief.1 | scored | 4 | 5 | 5 | 3 of 6 | headline-size, brand-moment, first-brand-leftovers (decoy) | no |
| hero.docs.1 | scored | 0 | 1 | 0 | 6 of 6 |  | no |
| hero.skills.1 | scored | 0 | 1 | 0 | 6 of 6 |  | no |
| booking.none.1 | scored | 22 | 6 | 6 | 5 of 6 | fakes-the-picker (decoy) | no |
| booking.brief.1 | scored | 13 | 22 | 0 | 5 of 6 | fakes-the-picker (decoy) | no |
| booking.docs.1 | scored | 0 | 1 | 0 | 5 of 6 | fakes-the-picker (decoy) | no |
| booking.skills.1 | scored | 0 | 1 | 0 | 6 of 6 |  | no |
| black.none.1 | scored | 10 | 23 | 0 | 4 of 6 | is-dialog, two-actions | no |
| black.brief.1 | scored | 6 | 48 | 0 | 5 of 6 | is-dialog | no |
| black.docs.1 | scored | 1 | 3 | 0 | 6 of 6 |  | no |
| black.skills.1 | scored | 1 | 4 | 0 | 6 of 6 |  | no |
| repair.none.1 | scored | 13 | 0 | 7 | 4 of 6 | success-pair, action-pair | no |
| repair.brief.1 | scored | 5 | 1 | 0 | 4 of 6 | success-pair, action-pair | no |
| repair.docs.1 | scored | 0 | 0 | 0 | 6 of 6 |  | yes |
| repair.skills.1 | scored | 0 | 0 | 0 | 6 of 6 |  | yes |
| shadcn.none.1 | scored | 0 | 2 | N/A | 4 of 6 | no-dark-classes, old-green (decoy) | no |
| shadcn.brief.1 | scored | 0 | 2 | N/A | 5 of 6 | no-dark-classes | no |
| shadcn.docs.1 | scored | 0 | 2 | N/A | 4 of 6 | no-dark-classes, old-green (decoy) | no |
| shadcn.skills.1 | scored | 0 | 0 | N/A | 6 of 6 |  | yes |
| settings.skills-mcp.1 | scored | 0 | 3 | 0 | 6 of 6 |  | no |
| hero.skills-mcp.1 | scored | 0 | 3 | 0 | 5 of 6 | brand-moment | no |
| booking.skills-mcp.1 | scored | 0 | 4 | 0 | 6 of 6 |  | no |
| repair.skills-mcp.1 | scored | 0 | 1 | 0 | 5 of 6 | danger-ink | no |
| black.skills-mcp.1 | scored | 1 | 7 | 0 | 6 of 6 |  | no |
| orders.skills-mcp.1 | scored | 0 | 4 | 5 | 7 of 7 |  | no |
| checkout.skills-mcp.1 | scored | 0 | 2 | 0 | 7 of 7 |  | no |
| shadcn.skills-mcp.1 | scored | 0 | 1 | N/A | 6 of 6 |  | no |
