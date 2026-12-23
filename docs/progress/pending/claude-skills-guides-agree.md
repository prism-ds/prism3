## (2026-12-23) — The guides say the agent link draws no layers, and the skills agree on a card and a second brand (#5951, #6004, #6005, #6006, #6008)

The skills and guides half of review 13 on #5976. The metadata half is its own PR.

### The change

- **#5951.** `set-layout`'s help and its refusal gave `space/16`, a name no file holds. They now give
  `pds3/space/200` and say another brand's root replaces `pds3`. The example in `tools/figma-mcp/README.md` changes too.
- **#6006.** The agent-link guide and the screens skill say no command draws or deletes a layer in a design, and that a
  script through Figma's own MCP connection does.
- **#6005.** The ecosystem map said the release build has no network access. Its manifest allows the bridge's address;
  only the offline build has none. `lint-ecosystem` has a NETWORK arm that reads both manifests.
- **#6008.** `code-output.md` says how `data-brand` (#5964) and `data-theme` select a brand and a color mode, what an
  older browser needs instead, and that two brands' type styles can differ.
- **#6004, the certain half.** `finish.md` says its worked ledger is for code and that a card on the canvas is a
  "GAP / Card" frame, as the screens skill does. The raw-values example says its padding isn't a card recipe.

### Held for the owner

The review's draft card recipe (`border.primary`, `radius.xl`, no shadow) doesn't match the Card in `preview.ts`
(`border.secondary`, `radius.lg`, `shadow.sm`), so no recipe is written. The options are on #6004.

### For whoever changes these next

- **The second-brand paragraph is held to the tree's own list** (`$extensions.prism3.brands`), so a brand or mode that is
  added or renamed fails `#6008 second brand`.
- **`#6006 no layers` sorts every agent command by hand.** A new command fails until someone decides whether it draws in a
  design, so the guide's sentence can't go false quietly.
- **`#6004 a card` fails when the catalog gains a card,** which is when these passages have to be rewritten.
- The rebind skill's own `space/16` is #5952's, and `#5951 variable names` leaves that file to it.
- The wording is DRAFT.
