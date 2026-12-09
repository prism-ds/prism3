## (2026-12-08) — The Button options' comments say they sit in the levers pane (#5112)

The comment half of batch #5022. Comments only, with no behavior change.

- **`apps/studio/src/domains/button-options.ts`.** The header said the Button options were drawn in the preview
  pane's Buttons block, and that the controls were "no longer in the levers pane". Since #2815 they are settings in
  the levers pane, after the Buttons section's sets, behind one closed disclosure line. The header now says so.
- **`apps/studio/src/shell/frame.ts`.** The Components entry's comment carried the same stale claim, "sit in the
  preview pane now". It is fixed here because it is the same defect in the comment that explains the same hold.
- **The hold itself is still needed, so its sentence stays, reworded.** The frame still leaves the Components levers
  pane unheld in a derived mode (no `derivedReadOnly`, #2700), so the options hold their own controls. The sentence
  now gives that reason, where before it gave the stale placement as the reason.

These comments ship in the unminified bundles, so `lint-us-english` and `lint-voice` read them.

**Already done on `main`:** #5124. Since #5132, `icon-set.ts`'s header says that adding a name is a minor bump of the
component contract (`COMPONENT_CONTRACT_VERSION`). The issue is closed with a pointer.
