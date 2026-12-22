## (2026-12-22) — Field labels can be hidden, and are by default on Search field, Counter and Slider (#5577)

**What changed.** The owner's decision on #5577 (question 1, 2026-12-22). Select and Code input gain `hideLabel` in code and a `label` switch in Figma, shown by default. Search field's and Slider's labels are hidden by default: `hideLabel` is true, Search field's switch is off, and Slider's `header` axis leads with `value`. The four fields a user types a form entry into always show their label. The rule is `docs/28` §5.7.38 and the build skill's `label-visibility`. Component contract 7.2.0, engine {{ENGINE_VERSION}}.

**What a default does to placed instances.** Figma shows an instance's own value for a switch, or the set's default when it has none. So moving Search field's default would take the label off every placed field nobody touched. A variant is different: a placed slider is an instance of one member, so reordering `header` only moves members in the grid.

**What Update does now.** A new ledger kind, `keep`, has two uses. For Search field's `label`, the update reads the instances showing it before the default is edited and writes the value back after (`apps/plugin/src/keep-default.ts`). After, not before, because a value equal to the current default may not be stored as an override. For Slider's `header`, a set built before #5441 lands on `both`, as it did, not on the new first value. Every other default still moves its untouched instances, as the fields' `message` did (#2926); `test-update-apply.ts` holds that. No `EXECUTOR_REVISION`: the write is in the apply, outside the executor.

**The limit.** The write reaches the file the update runs in. A file using the published library takes the new default when it accepts the library update. Nothing in the plugin can prevent that, so the options are on #5577.

**Not done: Counter's required marker (#4555 B).** Figma exposes a nested instance whole; no setting leaves out one property. Hiding the marker while keeping the label's text, emphasis and weight needs a second label set with no marker, which is a new component shape and the owner's call. The plan is on #5577.
