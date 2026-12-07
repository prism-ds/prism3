## (2026-12-07) — Studio: a sized link entry blocks the title floor and display ceiling switches that would drop it (#5081)

Owner decision of 2026-12-07 on #5081: option A. #5069 (#112) let `typography.links` name one size of a type, such as
`title.2xs` or `display.3xl`. The Studio still offered the switch that drops that rung (Title floor off, a lower
Largest display size), and the engine then refused the brand: "Link styles can't use title.2xs: this brand doesn't ship
that title size." Now the switch is disabled before it's flipped, with a reason, as a size set individually already
disables it (#2054, #2044).

### The change

- **`titleFloorBlocked()`** returns what holds title 2xs, `'pinned'`, `'link'` or `null`, instead of a boolean.
  **`ceilingBlocked()`** maps each refused ceiling to `{ size, by }` instead of a bare size. Both read sized link
  entries through `linkSizesOf(g, linkEntries())`, the reader the link chips are drawn from. A bare type name (every
  size) holds nothing: it follows the rungs.
- **Reasons.** Two new strings, owner-approved 2026-12-07, in the pinned reasons' pattern: "Leaves out title 2xs,
  which you picked for link styles." and "Smaller than display 3xl, which you picked for link styles." The pinned
  sentence ("which you set individually") isn't reused, because a link size isn't set individually.
- **Which reason wins.** The ceiling names the largest held size, as before, with that size's cause. When a pin and a
  link entry hold the same size, the pin's reason is shown.
- **The engine is unchanged.** Its refusal stays the backstop for a hand-written brand.

### Tests

`test-type-input.ts`: aurora with `title.2xs` linked refuses 18px (held by link), and the engine refuses it too; harbor
with `display.3xl` linked refuses sm to 2xl, each naming 3xl as link, and the engine refuses exactly those; bare links,
sizes that drop nothing, and pin-versus-link precedence each have an arm. `test-chrome.mjs` section 20b: the title 2xs
switch and the ceiling options as drawn, with the link reasons, and backing out returns the brand to its bytes.
