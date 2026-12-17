## (2026-12-16) — Scrim: the modal backdrop as a component, and the first def with no variant axes (#5436)

Scrim is the dim layer between the page and a dialog or sheet: one box bound to `color.scrim.default`, category
`overlay`, tier 3, Veil's tile, its own page beside Veil, and a 720px square (`container.narrow`) when it stands alone
(owner decisions on the wireframe, comment 7777647450). No KB brief and no new token.

### The shape no def had

Scrim has no props, no states and no variant axes, and nothing in the engine could build that: the schema refused an
empty `variantAxes`, and the projector threw for a member with no coordinate. The owner picked a standalone component
with no set (Q5436.6 A, comment 7786407821). So `emitAsComponents`, which built Icon and Spinner as `<id>/<value>`
components, now takes zero axes as well, and builds one component named `<id>` (`scrim`), the same name a set takes.
Three helpers in `anatomy-figma.ts` carry the naming (`standaloneComponentName`, `isStandaloneComponentOf`,
`standaloneComponentNames`), and every reader that matched `<id>/` by prefix now goes through them: the build, Update
file's plan and apply, the page header, the page moves and the MCP paste. A reader that already matched `name === id`
(build deps, holds, show-set) needed nothing.

### Scrim replaces `_scrim-backdrop`

Set up file no longer builds the private `_scrim-backdrop` template. Dialog's examples draw Scrim instances, taken
only from the Scrim a Scrim build stamped (not a designer's own `Scrim`, nor a duplicate of Prism3's), unbound from the 720 size before each is fitted. A file without Scrim draws
no scrims and says so once, asking for Scrim to be built rather than for Set up file (DRAFT wording). A file that
already holds `_scrim-backdrop` keeps it, unread; Dialog's next build clears the old instances, because both are
tagged as Dialog's furniture.

### Traps

- `variantNameErrors` split an empty member name into one pair with no key, and called it an undeclared axis. A
  def with no declared axes now reads `''` as no pairs; an empty name on a def that declares axes still fails.
- The instance size is not verified on a live host: an instance inherits the main's bound width and height, so the
  draw unbinds both before resizing. The shim records the unbind; a host may differ.
- Found and filed separately (#5477): `emit-figma-conventions.ts` reads `d.emitAsComponents`, which is always undefined (the
  flag is on `figmaProperties`), so the conventions file lists the standalone defs as component sets.
