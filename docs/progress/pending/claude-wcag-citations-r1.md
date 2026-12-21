## (2026-12-21) — WCAG citations read one way: 2.4.13 as intent, one title per criterion, 2.5.8 and 2.5.5 as a pair (#4531, #4532, #4552)

Item R-1 of the Components triage (#5483). Wording is DRAFT and pre-approved by the owner; the changed strings are
listed in the Ready comment.

### The change

- **2.4.13 as intent (#4531).** Sixteen defs stated Focus Appearance bare: accordion, checkbox-control,
  checkbox-group, checkbox-row, link, radio-control, radio-group, radio-row, segmented-control (item), switch-control,
  switch-row, tab and tabs, and three the issue missed: text-field, textarea and select. Each now says "as intent", the wording Button, IconButton, the fields and Slider already
  carried (#3654). `figma-description.ts` no longer says the ring width "meets WCAG 2.4.13".
- **One title per criterion (#4532).** `WCAG_TITLES` in `component-schema.ts` holds the titles for 2.4.13, 2.5.5, 2.5.8
  and 4.1.2. The defs changed to match: "Name/Role/Value" and "Name Role Value" became "Name, Role, Value", and 2.5.8
  is "Target Size (Minimum)" everywhere, including the four defs that wrote "Target Size —".
- **2.5.8 and 2.5.5 as Button's pair (#4552, second half).** Pagination, Tab, the segmented control and Slider each
  claimed a 44px target under 2.5.8. They now cite 2.5.8 (24×24) and 2.5.5 (44×44, as intent), the same two lines as
  Button.
- **The gate arm #3654 deferred.** `test.ts` scans every `accessibility.wcag` line of every def: the criterion must
  carry its table title, and a 2.4.13 line must say "as intent". The checker is a function, proved first against
  planted bad lines, and the real scan has a floor on lines read so it cannot pass on an empty read.

### Not changed

- `tree.ts` still describes the focus ring width token as "meets WCAG 2.4.13". Changing it moves a token
  description in the DTCG output, a different surface from component prose; filed separately.
- No `EXECUTOR_REVISION`, token contract or component contract moved.
