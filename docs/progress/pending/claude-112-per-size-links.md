## (2026-12-06) — Per-size link styles: `typography.links` takes `title.xs` (#112), and body and caption stay in (#4040)

Owner decisions of 2026-12-06 on #112 (the model proposal and the decision comment after it) and on #4040 (option 1).
A `typography.links` item is now a type name, which covers every size as before, or `<type>.<size>`, which covers that
size only. `[body, caption, title.xs]` adds `type.title.xs.<weight>-link` (and `-italic-link` with title in `italics`)
and nothing at any other title size. Body and caption must be listed, bare, and label stays at every size, so sizes
narrow display, title, eyebrow and code only.

### The change

- **Schema.** The `items.enum` gains the 28 `<type>.<size>` pairs any brand can ship (opt-in rungs included:
  `title.2xs`, `caption.xs`, `caption.sm`). An enum, not a pattern, so `lint-design-md-round-trip.ts` witnesses each
  value with no edit. Pairs for body, caption and label are in the enum on purpose: the schema accepts them and the
  engine refuses them in its own sentence, which is the one the author should read.
- **Engine.** `buildComposites` resolves a per-(type, size) link set (`linkOnAt`). Four refusals, each its own
  sentence: a type listed bare and sized, a sized label, a list missing or narrowing body or caption (#4040), and a size
  the brand doesn't ship. The last is checked after the build, against the built rungs, like the unconsumed `sizes`
  and `sizeOverrides` checks, because only the built set knows what `titleFloor`, `displayCeiling`, `sizeFloor` and
  `captionFloor` left in. `TYPE_LINK_REQUIRED` (body, caption) is exported beside `TYPE_LINK_ALWAYS`.
- **Studio.** Under Theme › Type › Every text type › Underlined link styles, body and caption are now locked on, like
  label, with the #4040 sentence as the reason. Under each other checked type, an "All sizes" / "Some sizes" switch;
  Some sizes starts at the smallest size and draws one `<size> · <px>px` chip per size. Clearing the last chip removes
  the type, as unticking it does. `setLink` and the new `setLinkSizes` take the item list the block was drawn from
  (#831) and still unset a list equal to the default (#2006).
- **Words.** The lever's tip is the owner's approved sentence; the design.md skill gets a `typography.links` row; the
  engine README states both forms.

### Why these choices

- **The size check reads the built set.** A rung can exist or not for five reasons (four levers and code's face), so
  restating that logic before the build would be a second copy to keep in step.
- **One sentence for the #4040 refusal and the Studio lock.** The lock says why the cell can't be cleared, and the
  refusal says why the list was refused; one sentence serves both, so they can't disagree. The owner approved it,
  and the tip below, on 2026-12-06.
- **`CONTRACT_VERSION` stays 17.0.0.** No corpus brand changes, so `guaranteed` is unchanged; `token-contract.ts
  --check` is green with no edit. `regen.ts` moves only `schema/lever-manifest.json` (the lever's tip and description).

### Fixtures that moved

Four `test.ts` arms built `links: ['body']` as a convenient input (font plan italics, the weights lever, the italics
lever, #2324's label underline). #4040 refuses that list, so each now builds `['body', 'caption']`. The weights-lever
arm asserted caption's link styles go when caption is unlisted, which can't happen now, so it shows an unlisted title
instead. No example brand, design.md or corpus brand sets `typography.links`.

In `apps/studio/test-type-input.ts`, the #3707 arm (unticking every link writes `[]`) is retired, and its registry file
in `packages/engine/test-arms/` is deleted in the same diff: body and caption are locked, so the Studio can't empty
the list now. That is also why #4041 can't happen any more.
